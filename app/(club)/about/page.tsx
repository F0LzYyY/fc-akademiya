import type { Metadata } from "next";
import Link from "next/link";
import { pageText } from "@/lib/site";
import { entries, settings } from "@/lib/data";
import { Empty, Galleries, Markdown, OfficialSource, PageHeading } from "@/components/public-ui";

export async function generateMetadata(): Promise<Metadata> { const site = await settings(); const copy = pageText(site,"about"); return { title:copy.title, description:copy.intro || site.about_intro, alternates:{canonical:"/about"} }; }
export default async function About() {
  const [site, galleries] = await Promise.all([settings(),entries("galleries")]);
  const topics = [
    ["История", site.history, site.history_source],
    ["Миссия", site.mission],
    ["Подход к подготовке", site.method],
    ["Возрастные направления", site.ages],
    ["Участие в соревнованиях", site.competition, site.competition_source],
    ["Достижения", site.achievements],
  ];
  return <><PageHeading title={pageText(site,"about").title} intro={pageText(site,"about").intro || site.about_intro} /><section className="section"><div className="wrap">
    <div className="about-grid">{topics.map(([title,text,source]) => <article key={title}><h2>{title}</h2>{text ? <Markdown>{text}</Markdown> : <Empty />}<OfficialSource url={source} /></article>)}</div>
    <section className="stack-section"><h2>Фотогалерея</h2><Galleries items={galleries.filter(g => g.category === "club" && !g.team_id && !g.facility_id && !g.news_id && !g.match_id)} empty /></section>
    <section className="stack-section"><h2>Порядок записи</h2><p>{site.join}</p><Link className="button button-green" href="/contacts#join">Связаться с клубом</Link></section>
  </div></section></>;
}
