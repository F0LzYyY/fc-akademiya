import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { CalendarDays, MapPin, Trophy } from "lucide-react";
import { galleryMedia } from "@/lib/data";
import { displayDate, matchStatuses, publicPath, type Entry, type Section } from "@/lib/model";
import { Lightbox } from "./interaction";

export const mediaUrl = (id: string) => "/media/" + id;
export const tel = (phone: string) => "tel:" + phone.replace(/[^+0-9]/g, "");
export const str = (value: Entry[string]) => typeof value === "string" ? value : undefined;

export function Picture({ id, src, alt, preload = false }: { id?: string | null; src?: string; alt: string; preload?: boolean }) {
  const path = id ? mediaUrl(id) : src;
  if (!path) return null;
  return <Image src={path} alt={alt} fill unoptimized={!!id} sizes={preload ? "100vw" : "(max-width: 700px) 100vw, (max-width: 1050px) 50vw, 40vw"} preload={preload} />;
}

export function Markdown({ children }: { children?: string }) {
  if (!children) return null;
  return <div className="prose"><ReactMarkdown skipHtml urlTransform={(url, key) => {
    if (key === "src") return /^\/media\/[0-9a-f-]{36}$/.test(url) ? url : "";
    return /^https?:\/\//i.test(url) || /^\/(?!\/)/.test(url) || url.startsWith("#") ? url : "";
  }}>{children}</ReactMarkdown></div>;
}

export function PageHeading({ title, intro }: { title: string; intro?: string }) {
  return <section className="page-heading"><div className="wrap"><div className="pitch-line" aria-hidden="true" /><Link href="/">Главная</Link><h1>{title}</h1>{intro && <p>{intro}</p>}</div></section>;
}

export function Empty({ title = "Информация обновляется", text }: { title?: string; text?: string }) {
  return <div className="empty"><span className="board-icon"><CalendarDays size={22} /></span><div><strong>{title}</strong>{text && <p>{text}</p>}</div></div>;
}

export function OfficialSource({ url, label = "Источник" }: { url?: string; label?: string }) {
  return url ? <a className="source" href={url}>{label}</a> : null;
}

export function Cards({ section, items, categories = {} }: { section: Section; items: Entry[]; categories?: Record<string, string> }) {
  if (!items.length) return <Empty />;
  return <div className={"cards " + (section === "news" ? "news-grid" : "")}>{items.map(item => {
    const news = section === "news";
    return <article className={"card card-" + section} key={item.id}>
      <Link href={publicPath(section, item.slug)} className="card-link">
        {item.media_id && <div className="card-photo"><Picture id={item.media_id} alt={item.media_alt || item.title} /></div>}
        <div className="card-content"><div className="card-meta">{news ? <><span>{categories[item.category || ""]}</span><time dateTime={new Date(item.published_at).toISOString()}>{displayDate(item.published_at)}</time></> : section === "teams" ? <span>{item.age_group} · Сезон {item.season}</span> : <span>{item.position as string || categories[item.category || ""]}</span>}</div>
        <h3>{item.title}</h3>{(item.summary || item.specialization) && <p>{str(item.summary || item.specialization)}</p>}</div>
      </Link>
    </article>;
  })}</div>;
}

export function MatchList({ items, teams, tournaments, facilities }: { items: Entry[]; teams: Entry[]; tournaments: Entry[]; facilities: Entry[] }) {
  if (!items.length) return <Empty />;
  return <div className="match-list">{items.map(item => {
    const team = teams.find(team => team.id === item.team_id);
    const tournament = tournaments.find(t => t.id === item.tournament_id);
    const venue = facilities.find(f => f.id === item.facility_id)?.title || str(item.venue);
    return <article key={item.id} className="match-card">
      <div className="match-date"><CalendarDays size={18} /><span>{item.starts_at && displayDate(item.starts_at, true)}</span><span className="status-chip">{matchStatuses[item.category as keyof typeof matchStatuses]}</span></div>
      <div className="match-teams"><span>{team?.title}</span><strong>{item.category === "completed" ? item.score_for + " : " + item.score_against : "—"}</strong><span>{item.title}</span></div>
      <div className="match-details">{tournament && <span><Trophy size={17} />{tournament.title}</span>}{venue && <span><MapPin size={17} />{venue}</span>}<Link href={"/matches/" + item.slug}>О матче</Link></div>
    </article>;
  })}</div>;
}

export async function Galleries({ items, empty = false }: { items: Entry[]; empty?: boolean }) {
  const assets = await galleryMedia(items.map(item => item.id));
  if (!assets.length) return empty ? <Empty text="Фотографии появятся после публикации." /> : null;
  return <div className="gallery-groups">{items.map(item => {
    const photos = assets.filter(asset => asset.gallery_id === item.id);
    return photos.length ? <section key={item.id} id={item.slug}><h3>{item.title}</h3><Markdown>{str(item.body)}</Markdown><Lightbox assets={photos} /></section> : null;
  })}</div>;
}

export function Filters({ children, reset }: { children: React.ReactNode; reset: string }) {
  return <form className="filters" method="get">{children}<button type="submit" className="button button-green">Показать</button><Link className="reset" href={reset}>Сбросить</Link></form>;
}

export function Pick({ name, title, value, options }: { name: string; title: string; value?: string; options: { id: string; title: string }[] }) {
  return <label>{title}<select name={name} defaultValue={value || ""}><option value="">Все</option>{options.map(option => <option key={option.id} value={option.id}>{option.title}</option>)}</select></label>;
}
export const options = (data: Record<string, string>) => Object.entries(data).map(([id,title]) => ({ id, title }));
export const distinct = (items: Entry[], key: string) => Array.from(new Set(items.map(item => str(item[key])).filter((value): value is string => !!value))).sort().reverse().map(value => ({ id: value, title: value }));
export const optionEntries = (items: Entry[]) => items.map(({ id, title }) => ({ id, title }));

export type FiltersInput = Promise<Record<string, string | string[] | undefined>>;
export const filterValue = (value: string | string[] | undefined) => typeof value === "string" ? value.trim().slice(0, 180) : "";
