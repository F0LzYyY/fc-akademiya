import { z } from "zod";
import { session } from "@/lib/auth";
import { rows, visibility } from "@/lib/data";

const notFound = () => new Response(null,{status:404});
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) return notFound();
  const published = visibility();
  const teamVisible = "EXISTS (SELECT 1 FROM team t WHERE t.id=e.team_id AND " + visibility("t") + ")";
  const checks = [
    "SELECT 1 FROM site_settings WHERE media_id=$1",
    ...["coach","team","match","news","facility","equipment"].map(table => "SELECT 1 FROM " + table + " e WHERE " + published + (table === "match" ? " AND " + teamVisible : "") + " AND (media_id=$1 OR strpos(body,'/media/' || $1::text)>0)"),
    "SELECT 1 FROM gallery_asset ga JOIN gallery e ON e.id=ga.gallery_id WHERE ga.media_id=$1 AND " + published +
    " AND (e.team_id IS NULL OR " + teamVisible + ")" +
    [["facility_id","facility"],["news_id","news"],["match_id","match"]].map(([field,table]) => " AND (e." + field + " IS NULL OR EXISTS (SELECT 1 FROM " + table + " a WHERE a.id=e." + field + " AND " + visibility("a") + "))").join(""),
  ];
  const visible = (await rows<{ visible: boolean }>("SELECT EXISTS(" + checks.join(" UNION ALL ") + ") AS visible", [id]))[0].visible;
  if (!visible && !await session()) return notFound();
  const column = new URL(request.url).searchParams.has("thumb") ? "thumbnail" : "photo";
  const asset = (await rows<{ bytes: Uint8Array }>("SELECT " + column + " AS bytes FROM media_asset WHERE id=$1", [id]))[0];
  if (!asset) return notFound();
  return new Response(new Uint8Array(asset.bytes), { headers: { "Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff" } });
}
