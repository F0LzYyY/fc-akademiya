import type { MetadataRoute } from "next";
import { entries } from "@/lib/data";
import { publicPath } from "@/lib/model";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = new URL(process.env.SITE_URL || "http://localhost:3000");
  const staticPages = ["/","/board","/about","/teams","/coaches","/matches","/news","/infrastructure","/equipment","/contacts","/privacy"];
  const sections = ["teams","coaches","matches","news","equipment"] as const;
  const records = await Promise.all(sections.map(async section => (await entries(section)).map(item => ({ url: new URL(publicPath(section,item.slug),base).href, lastModified: item.updated_at }))));
  return [...staticPages.map(path => ({ url: new URL(path,base).href })), ...records.flat()];
}
