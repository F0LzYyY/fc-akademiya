import { timestamp } from "@/lib/data";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, entries, newsFeed, settings } from "@/lib/data";
import { pageText } from "@/lib/site";
import { equipment, matchStatuses } from "@/lib/model";
import { Cards, distinct, filterValue, Filters, type FiltersInput, MatchList, optionEntries, options, PageHeading, Pick } from "@/components/public-ui";

const listing = ["teams","coaches","matches","news","equipment"] as const;
type PageProps = { params: Promise<{ section: string }>; searchParams: FiltersInput };
type Listing = typeof listing[number];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { section } = await params;
  const page = listing.includes(section as Listing) ? pageText(await settings(),section as Listing) : null;
  return page ? { title: page.title, description: page.intro, alternates: { canonical: "/" + section } } : {};
}

export default async function ListPage({ params, searchParams }: PageProps) {
  const [{ section: value }, filter] = await Promise.all([params, searchParams]);
  if (!listing.includes(value as Listing)) notFound();
  const section = value as Listing;
  const { title, intro } = pageText(await settings(),section);
  const season = filterValue(filter.season);
  const age = filterValue(filter.age);
  const search = filterValue(filter.q);
  const category = filterValue(filter.category);
  const teamId = filterValue(filter.team);
  const tournamentId = filterValue(filter.tournament);
  const page = Math.min(10000, Math.max(1, Math.floor(Number(filterValue(filter.page)) || 1)));
  let content: React.ReactNode;

  if (section === "news") {
    const [news, cats] = await Promise.all([newsFeed(search, category, page), categories()]);
    function pageHref(index: number) {
      const params = new URLSearchParams({ page: String(index) });
      if (search) params.set("q", search);
      if (category) params.set("category", category);
      return "/news?" + params.toString();
    }
    content = <>
      <Filters reset="/news"><label>Поиск<input type="search" name="q" placeholder="Название или текст" defaultValue={search} maxLength={180} /></label><Pick name="category" title="Категория" value={category} options={cats} /></Filters>
      <Cards section={section} items={news.slice(0,9)} categories={Object.fromEntries(cats.map(c => [c.id,c.title]))} />
      {(page > 1 || news.length > 9) && <nav className="pagination" aria-label="Страницы новостей">{page > 1 && <Link className="button button-outline" href={pageHref(page - 1)}>Предыдущая</Link>}<span>Страница {page}</span>{news.length > 9 && <Link className="button button-outline" href={pageHref(page + 1)}>Следующая</Link>}</nav>}
    </>;
  } else if (section === "teams") {
    const teams = await entries(section);
    const filtered = teams.filter(team => (!age || team.age_group === age) && (!season || team.season === season) && (!search || team.title.toLowerCase().includes(search.toLowerCase())));
    content = <>
      <Filters reset="/teams"><label>Поиск команды<input type="search" name="q" defaultValue={search} placeholder="Название команды" /></label><Pick name="age" title="Возраст" value={age} options={distinct(teams,"age_group")} /><Pick name="season" title="Сезон" value={season} options={distinct(teams,"season")} /></Filters>
      <Cards section={section} items={filtered} />
    </>;
  } else if (section === "matches") {
    const [matches, teams, tournaments, facilities] = await Promise.all([entries(section), entries("teams"), entries("tournaments"), entries("facilities")]);
    const filtered = matches.filter(m =>
      (!teamId || m.team_id === teamId) && (!tournamentId || m.tournament_id === tournamentId) &&
      (!season || (tournaments.find(t => t.id === m.tournament_id)?.season || teams.find(t => t.id === m.team_id)?.season) === season) &&
      (!category || m.category === category));
    const now = await timestamp();
    const upcoming = filtered.filter(m => m.category === "upcoming" && +new Date(m.starts_at!) >= now);
    const past = filtered.filter(m => m.category !== "upcoming" || +new Date(m.starts_at!) < now);
    content = <><Filters reset="/matches"><Pick title="Статус" name="category" value={category} options={options(matchStatuses)} /><Pick title="Команда" name="team" value={teamId} options={optionEntries(teams)} /><Pick title="Турнир" name="tournament" value={tournamentId} options={optionEntries(tournaments)} /><Pick title="Сезон" name="season" value={season} options={distinct([...teams,...tournaments],"season")} /></Filters>
      {category !== "completed" && category !== "cancelled" && <section className="stack-section"><h2>Ближайшие матчи</h2><MatchList items={upcoming.sort((a,b) => +new Date(a.starts_at!) - +new Date(b.starts_at!))} teams={teams} tournaments={tournaments} facilities={facilities} /></section>}
      {category !== "upcoming" && <section className="stack-section"><h2>Прошедшие матчи</h2><MatchList items={past.sort((a,b) => +new Date(b.starts_at!) - +new Date(a.starts_at!))} teams={teams} tournaments={tournaments} facilities={facilities} /></section>}
    </>;
  } else {
    const data = await entries(section);
    content = <>{section === "equipment" && <Filters reset="/equipment"><Pick title="Категория" name="category" value={category} options={options(equipment)} /></Filters>}
      <Cards section={section} items={data.filter(e => !category || e.category === category)} categories={equipment} />
    </>;
  }
  return <><PageHeading title={title} intro={intro} /><section className="section"><div className="wrap">{content}</div></section></>;
}
