import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChevronRight, Megaphone } from "lucide-react";
import { categories, entries, settings } from "@/lib/data";
import { displayDate, type Entry, type Settings } from "@/lib/model";
import { clubCalendar } from "@/lib/club-calendar";
import { crestSource, pageText } from "@/lib/site";
import { Picture, str } from "@/components/public-ui";

export default async function Home() {
  const [site, news, categoriesList, calendar, notices] = await Promise.all([
    settings(), entries("news"), categories(), clubCalendar(), entries("announcements"),
  ]);
  const lead = news.find(item => item.id === site.home_feature) || news[0];
  const remaining = news.filter(item => item.id !== lead?.id).slice(0,3);
  const labels = Object.fromEntries(categoriesList.map(c => [c.id,c.title]));
  const announcement = notices[0];
  return <div className="home-front">
    <div className="wrap">
      <div className="home-masthead">
        <h1>{site.home_title || site.club_name}</h1>
        <span>{site.city}<i />{site.region}</span>
      </div>
      <div className="home-grid">
        <div className="lead-story">
          <div className="lead-copy">
            {lead && <div className="lead-label">{site.home_feature_label || "Главная новость"}</div>}
            {lead ? <>
              <h2><Link href={"/news/" + lead.slug}>{lead.title}</Link></h2>
              {lead.summary && <p>{str(lead.summary)}</p>}
              <div className="lead-meta"><time dateTime={new Date(lead.published_at).toISOString()}>{displayDate(lead.published_at)}</time><span>{labels[lead.category || ""]}</span></div>
              <Link className="lead-link" href={"/news/" + lead.slug}>Читать новость <ChevronRight size={18} /></Link>
            </> : <>
              <h2>{site.hero_title || site.club_name}</h2>
              {site.hero_caption && <p>{site.hero_caption}</p>}
              <Link className="lead-link" href="/about">{pageText(site,"about").title} <ChevronRight size={18} /></Link>
            </>}
          </div>
          <div className={"lead-visual" + (lead?.media_id || site.hero_image ? " lead-photo" : " lead-crest")}>
            <Picture id={lead?.media_id || site.hero_image || site.logo} src={crestSource} alt={lead?.media_id ? lead.media_alt || lead.title : site.hero_image ? site.club_name || "" : "Эмблема ФК «Академия»"} preload />
          </div>
        </div>
        <section className="match-centre" aria-labelledby="matches-home-title">
          <header><CalendarDays size={19} /><h2 id="matches-home-title">{site.home_matches_title || "Матч-центр"}</h2></header>
          <MatchBrief item={calendar.upcoming[0]} label="Ближайший матч" calendar={calendar} site={site} />
          <MatchBrief item={calendar.results[0]} label="Последний результат" calendar={calendar} site={site} />
          <Link className="section-link" href="/matches">Календарь и результаты <ChevronRight size={17} /></Link>
        </section>
      </div>
      <div className="home-lower">
        <section className="home-news" aria-labelledby="home-news-title">
          <div className="front-section-heading"><h2 id="home-news-title">{site.home_news_title || "Клубные новости"}</h2><Link className="section-link" href="/news">Все новости <ChevronRight size={17} /></Link></div>
          {remaining.length ? <div className="headline-list">{remaining.map(item => <article className="headline" key={item.id}>
            <div><time dateTime={new Date(item.published_at).toISOString()}>{displayDate(item.published_at)}</time><span>{labels[item.category || ""]}</span></div>
            <h3><Link href={"/news/" + item.slug}>{item.title}</Link></h3>{item.summary && <p>{str(item.summary)}</p>}
          </article>)}</div> : <p className="home-muted">Новые публикации появятся в ленте клуба.</p>}
        </section>
        <section className="front-board" aria-labelledby="home-board-title">
          <div className="front-section-heading"><h2 id="home-board-title">{site.home_board_title || "Информационный стенд"}</h2><Megaphone aria-hidden="true" size={21} /></div>
          {announcement ? <article><p className="board-brief-date">{announcement.urgent && <strong>Срочно · </strong>}{displayDate(announcement.published_at)}</p><h3>{announcement.title}</h3></article> : <p>{site.home_board_caption}</p>}
          <Link className="section-link" href="/board">Открыть стенд <ArrowUpRight size={17} /></Link>
        </section>
      </div>
    </div>
  </div>;
}

function MatchBrief({ item, label, calendar, site }: {
  item?: Entry; label: string; calendar: Awaited<ReturnType<typeof clubCalendar>>; site: Settings;
}) {
  const team = calendar.teams.find(value => value.id === item?.team_id);
  const competition = calendar.tournaments.find(value => value.id === item?.tournament_id);
  return <div className="match-brief">
    <div className="match-brief-label">{label}</div>
    {item ? <>
      <div className="match-brief-date">{item.starts_at && displayDate(item.starts_at)}</div>
      <Link className="match-brief-score" href={"/matches/" + item.slug}>
        <span>{team?.title || site.club_name}</span><strong>{item.category === "completed" ? item.score_for + ":" + item.score_against : new Intl.DateTimeFormat("ru-RU",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Saratov"}).format(new Date(item.starts_at!))}</strong><span>{item.title}</span>
      </Link>
      {competition && <p className="match-brief-tournament">{competition.title}</p>}
    </> : <p className="match-brief-empty">Информация обновляется</p>}
  </div>;
}
