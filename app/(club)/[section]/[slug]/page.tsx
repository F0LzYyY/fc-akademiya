import { timestamp } from "@/lib/data";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, entries, entry, relatedCoaches, relatedTeams } from "@/lib/data";
import { displayDate, equipment, matchStatuses, type Entry, type Section } from "@/lib/model";
import { Cards, Empty, Galleries, Markdown, MatchList, mediaUrl, OfficialSource, PageHeading, Picture, str } from "@/components/public-ui";
import { Share } from "@/components/interaction";

const detailSections = ["teams","coaches","news","matches","equipment"] as const;
type Detail = typeof detailSections[number];
type Props = { params: Promise<{ section: string; slug: string }> };
const isDetail = (value: string): value is Detail => detailSections.includes(value as Detail);
const name: Partial<Record<Section, string>> = { teams: "Все команды", coaches: "Все тренеры", news: "Все новости", matches: "Календарь матчей", equipment: "Вся экипировка" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section, slug } = await params;
  if (!isDetail(section)) return {};
  const item = await entry(section, slug);
  if (!item) return {};
  const title = str(item.seo_title) || item.title;
  const description = str(item.seo_description || item.summary || item.specialization);
  const url = "/" + section + "/" + slug;
  return { title, description, alternates: { canonical: url },
    openGraph: { title, description, url, ...(section === "news" ? { type: "article", publishedTime: new Date(item.published_at).toISOString() } : {}), ...(item.media_id ? { images: [{ url: mediaUrl(item.media_id), alt: item.media_alt || item.title }] } : {}) } };
}

function DetailFacts({ item, labels }: { item: Entry; labels: Record<string, string> }) {
  const values = Object.entries(labels).filter(([key]) => item[key]);
  return values.length ? <dl className="facts">{values.map(([key,label]) => <div key={key}><dt>{label}</dt><dd>{str(item[key])}</dd></div>)}</dl> : null;
}

export default async function DetailPage({ params }: Props) {
  const { section, slug } = await params;
  if (!isDetail(section)) notFound();
  const item = await entry(section, slug);
  if (!item) notFound();
  let pageTitle = item.title;
  let subtitle = str(item.summary);
  let extra: React.ReactNode;
  let galleries: Entry[] = [];
  if (section === "news") {
    const [cats, gallery, teams, tournaments] = await Promise.all([categories(), entries("galleries"), entries("teams"), entries("tournaments")]);
    galleries = gallery.filter(e => e.news_id === item.id);
    const team = teams.find(t => t.id === item.team_id);
    const tournament = tournaments.find(t => t.id === item.tournament_id);
    extra = <><div className="article-meta"><span>{cats.find(c => c.id === item.category)?.title}</span><time dateTime={new Date(item.published_at).toISOString()}>{displayDate(item.published_at)}</time>{item.author && <span>{str(item.author)}</span>}{team && <Link href={"/teams/" + team.slug}>{team.title}</Link>}{tournament && <Link href={"/matches?tournament=" + tournament.id}>{tournament.title}</Link>}</div><Share /></>;
  }
  if (section === "teams") {
    subtitle = [item.age_group, "Сезон " + item.season, subtitle].filter(Boolean).join(" · ");
    const [coaches, schedule, matches, tournaments, facilities, gallery] = await Promise.all([relatedCoaches(item.id), entries("schedule"), entries("matches"), entries("tournaments"), entries("facilities"), entries("galleries")]);
    galleries = gallery.filter(e => e.team_id === item.id);
    const now = await timestamp();
    const sessions = schedule.filter(s => s.team_id === item.id && +new Date(s.ends_at || s.starts_at!) >= now).sort((a,b) => +new Date(a.starts_at!) - +new Date(b.starts_at!));
    const games = matches.filter(m => m.team_id === item.id).sort((a,b) => +new Date(b.starts_at!) - +new Date(a.starts_at!));
    const competition = tournaments.filter(t => games.some(m => m.tournament_id === t.id));
    extra = <><section className="stack-section"><h2>Тренеры</h2><Cards section="coaches" items={coaches} /></section>
      <section className="stack-section"><h2>Расписание тренировок</h2>{sessions.length ? <div className="schedule-list">{sessions.map(s => <article key={s.id}><h3>{s.title}</h3><p>{displayDate(s.starts_at!,true)}{s.ends_at ? " — " + displayDate(s.ends_at,true) : ""}</p><p>{str(s.venue) || facilities.find(f => f.id === s.facility_id)?.title}</p><Markdown>{str(s.body)}</Markdown></article>)}</div> : <Empty />}</section>
      <section className="stack-section"><h2>Матчи и результаты</h2><MatchList items={games} teams={[item]} tournaments={tournaments} facilities={facilities} /></section>
      {competition.length > 0 && <section className="stack-section"><h2>Турниры</h2><ul>{competition.map(t => <li key={t.id}><Link href={"/matches?tournament=" + t.id}>{t.title}</Link></li>)}</ul></section>}
      {item.awards && <section className="stack-section"><h2>Достижения</h2><Markdown>{str(item.awards)}</Markdown></section>}
    </>;
  }
  if (section === "coaches") {
    subtitle = str(item.position);
    const teams = await relatedTeams(item.id);
    extra = <><DetailFacts item={item} labels={{ specialization: "Специализация", education: "Образование и квалификация", licenses: "Лицензии", experience: "Опыт", awards: "Достижения" }} />
      <section className="stack-section"><h2>Связанные команды</h2><Cards section="teams" items={teams} /></section></>;
  }
  if (section === "matches") {
    const [teams, tournaments, facilities, gallery] = await Promise.all([entries("teams"), entries("tournaments"), entries("facilities"), entries("galleries")]);
    const team = teams.find(t => t.id === item.team_id);
    galleries = gallery.filter(e => e.match_id === item.id);
    subtitle = [displayDate(item.starts_at!, true), matchStatuses[item.category as keyof typeof matchStatuses]].filter(Boolean).join(" · ");
    extra = <MatchList items={[item]} teams={teams} tournaments={tournaments} facilities={facilities} />;
    pageTitle = (team?.title || "Академия") + " — " + item.title;
  }
  if (section === "equipment") subtitle = equipment[item.category as keyof typeof equipment] || subtitle;
  return <><PageHeading title={pageTitle} intro={subtitle} /><section className="section"><div className="wrap detail">
    <Link className="source" href={"/" + section}>{name[section]}</Link>
    {item.media_id && <figure className="detail-photo"><Picture id={item.media_id} alt={item.media_alt || item.title} /></figure>}
    {section === "news" && extra}
    <Markdown>{str(item.body)}</Markdown>
    <OfficialSource url={str(item.source_url)} />
    {section !== "news" && extra}
    {galleries.length > 0 && <section className="stack-section"><h2>Фотогалерея</h2><Galleries items={galleries} /></section>}
  </div></section></>;
}
