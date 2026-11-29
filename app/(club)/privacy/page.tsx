import { pageText } from "@/lib/site";
import type { Metadata } from "next";
import { settings } from "@/lib/data";
import { Markdown, PageHeading } from "@/components/public-ui";

export async function generateMetadata(): Promise<Metadata> {
  const { title, intro } = pageText(await settings(),"privacy");
  return { title, description:intro, alternates:{canonical:"/privacy"} };
}
export default async function Privacy() {
  const site = await settings();
  return <><PageHeading {...pageText(site,"privacy")} /><section className="section"><div className="wrap detail">
    {site.operator && <><h2>Оператор</h2><Markdown>{site.operator}</Markdown></>}
    <Markdown>{site.privacy}</Markdown>
  </div></section></>;
}
