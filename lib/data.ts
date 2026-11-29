import { cache } from "react";
import { query } from "./database.mjs";
import { sections, type Section, type Entry, type Media, type Option, type Settings } from "./model";

export async function rows<T>(sql: string, values: unknown[] = []) {
  const result = await query(sql, values);
  return result.rows as T[];
}

export const settings = cache(async () => {
  const data = await rows<{ key: string; value: string; media_id: string | null }>("SELECT * FROM site_settings");
  return Object.fromEntries(data.map((row) => [row.key, row.media_id || row.value])) as Settings;
});

export const categories = cache(() => rows<Option>("SELECT * FROM news_category ORDER BY title"));
export const mediaList = () => rows<Media>("SELECT id,name,alt,width,height FROM media_asset ORDER BY created_at DESC");
const mediaSections: Section[] = ["news", "teams", "coaches", "facilities", "equipment", "matches"];

function from(section: Section) {
  const base = "FROM " + sections[section].table + " e";
  return mediaSections.includes(section) ? base + " LEFT JOIN media_asset m ON m.id=e.media_id" : base;
}

export const visibility = (alias = "e") => alias + ".status='published' AND " + alias + ".published_at <= now()";
const columns = (section: Section) => mediaSections.includes(section) ? "e.*,m.alt AS media_alt" : "e.*";

export const entries = cache((section: Section, includeHidden = false) => {
  const predicates = includeHidden ? [] : [visibility()];
  if (!includeHidden && section === "announcements") predicates.push("(e.starts_at IS NULL OR e.starts_at <= now())", "(e.ends_at IS NULL OR e.ends_at > now())");
  if (!includeHidden && (section === "matches" || section === "schedule")) predicates.push("EXISTS (SELECT 1 FROM team t WHERE t.id=e.team_id AND " + visibility("t") + ")");
  if (!includeHidden && (section === "announcements" || section === "galleries")) predicates.push("(e.team_id IS NULL OR EXISTS (SELECT 1 FROM team t WHERE t.id=e.team_id AND " + visibility("t") + "))");
  if (!includeHidden && section === "galleries") {
    for (const [field, table] of [["facility_id","facility"],["news_id","news"],["match_id","match"]]) {
      predicates.push("(e." + field + " IS NULL OR EXISTS (SELECT 1 FROM " + table + " t WHERE t.id=e." + field + " AND " + visibility("t") + "))");
    }
  }
  const rank = section === "announcements" ? "e.pinned DESC,e.urgent DESC,e.priority DESC," : "";
  return rows<Entry>("SELECT " + columns(section) + " " + from(section) +
    (predicates.length ? " WHERE " + predicates.join(" AND ") : "") + " ORDER BY " + rank + "e.published_at DESC,e.title");
});

export const entry = cache(async (section: Section, slug: string, includeHidden = false) => {
  if (section === "matches" && !includeHidden) return (await entries(section)).find((item) => item.slug === slug);
  return (await rows<Entry>("SELECT " + columns(section) + " " + from(section) +
    " WHERE e.slug=$1" + (includeHidden ? "" : " AND " + visibility()), [slug]))[0];
});

export async function relatedCoaches(id: string) {
  return rows<Entry>("SELECT e.*,m.alt AS media_alt FROM team_coach tc JOIN coach e ON e.id=tc.coach_id LEFT JOIN media_asset m ON m.id=e.media_id WHERE tc.team_id=$1 AND " + visibility() + " ORDER BY e.title", [id]);
}

export async function relatedTeams(id: string) {
  return rows<Entry>("SELECT e.*,m.alt AS media_alt FROM team_coach tc JOIN team e ON e.id=tc.team_id LEFT JOIN media_asset m ON m.id=e.media_id WHERE tc.coach_id=$1 AND " + visibility() + " ORDER BY e.title", [id]);
}

export async function galleryMedia(ids: string[]) {
  if (!ids.length) return [];
  return rows<Media & { gallery_id: string }>("SELECT m.id,m.name,m.alt,m.width,m.height,ga.gallery_id FROM gallery_asset ga JOIN media_asset m ON m.id=ga.media_id WHERE ga.gallery_id=ANY($1::uuid[]) ORDER BY ga.position", [ids]);
}

export async function newsFeed(term: string, category: string, page: number) {
  const parameters = ["%" + term.replace(/[\\%_]/g, "\\$&") + "%", category, (page - 1) * 9];
  return rows<Entry>("SELECT " + columns("news") + " " + from("news") + " WHERE " + visibility() +
    " AND (e.title ILIKE $1 OR e.summary ILIKE $1 OR e.body ILIKE $1) AND ($2='' OR e.category=$2) ORDER BY e.published_at DESC,e.id LIMIT 10 OFFSET $3", parameters);
}
export const timestamp = cache(async () => +(await rows<{time: Date}>("SELECT now() AS time"))[0].time);
