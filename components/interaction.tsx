"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { CalendarDays, CircleAlert, ClipboardList, ListFilter, Megaphone, Menu as MenuIcon, Phone, Send, Share2, Trophy, X } from "lucide-react";
import type { Media } from "@/lib/model";

export function Menu({ routes, telegram, cta }: { routes: readonly (readonly [string, string])[]; telegram?: string; cta?: string }) {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const links = routes.map(([href, text]) => <Link key={href} href={href} aria-current={path === href || href !== "/" && path.startsWith(href + "/") ? "page" : undefined} onClick={() => { if (menu.current) menu.current.open = false; }}>{text}</Link>);
  return <>
    <nav className="club-nav-links" aria-label="Главное меню">{links}</nav>
    <details className="mobile-nav" ref={menu} onKeyDown={(event) => { if (event.key === "Escape" && menu.current) { menu.current.open = false; menu.current.querySelector("summary")?.focus(); } }}>
      <summary aria-label="Главное меню"><MenuIcon className="menu-open" size={25} /><X className="menu-close" size={25} /></summary>
      <nav aria-label="Мобильное меню">{links}
        <Link className="button button-green" href="/contacts#join" onClick={() => { if (menu.current) menu.current.open = false; }}>{cta || "Записаться на просмотр"}</Link>
        {telegram && <a href={telegram}><Send size={17} />Telegram</a>}
      </nav>
    </details>
  </>;
}

const icons = { all: ListFilter, matches: Trophy, schedule: CalendarDays, notices: Megaphone, contacts: Phone };
export type BoardItem = {
  id: string; category: string; label: string; title: string; line?: string; date?: string;
  team?: string; urgent?: boolean; pinned?: boolean; href?: string; score?: string;
};

export function Board({ items, teams, filters }: { items: BoardItem[]; teams: { id: string; title: string }[]; filters: { id: string; title: string }[] }) {
  const [category, setCategory] = useState("all");
  const [team, setTeam] = useState("");
  const [expanded, setExpanded] = useState(false);
  const filtered = items.filter((item) =>
    (category === "all" || item.category === category || (category === "notices" && !["matches","schedule","contacts"].includes(item.category))) &&
    (!team || item.team === team));
  const visible = expanded ? filtered : filtered.slice(0, 4);
  return <div className="board-widget">
    <div className="board-tools">
      <div className="board-tabs" role="group" aria-label="Разделы стенда">
        {filters.slice(0,5).map(({ id, title }) => { const Icon = icons[id as keyof typeof icons] || Megaphone; return <button type="button" aria-pressed={category === id} key={id} onClick={() => { setCategory(id); setExpanded(false); }}><Icon size={17} />{title}</button>; })}
      </div>
      <label className="board-category"><span className="visually-hidden">Категория</span><select value={category} onChange={(e) => { setCategory(e.target.value); setExpanded(false); }}>{filters.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <label className="board-team"><span className="visually-hidden">Команда</span><select value={team} onChange={(e) => { setTeam(e.target.value); setExpanded(false); }}><option value="">Все команды</option>{teams.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
    </div>
    <div className="board-list" aria-live="polite">
      {visible.length ? visible.map(item => <article key={item.id} className={"board-row" + (item.urgent ? " is-urgent" : "")}>
        <div className="board-icon">{item.urgent ? <CircleAlert size={21} /> : item.category === "matches" ? <Trophy size={21} /> : item.category === "schedule" ? <CalendarDays size={21} /> : item.category === "contacts" ? <Phone size={20} /> : <Megaphone size={21} />}</div>
        <div><div className="row-label">{item.urgent ? "Срочно · " : ""}{item.pinned ? "Закреплено · " : ""}{item.label}</div>
          <h3>{item.href ? <Link href={item.href}>{item.title}</Link> : item.title}</h3>{item.line && <p>{item.line}</p>}</div>
        <div className="board-meta">{item.score && <strong>{item.score}</strong>}{item.date && <span>{item.date}</span>}</div>
      </article>) : <div className="board-empty"><span className="board-icon"><ClipboardList size={25} /></span><div><strong>Информация обновляется</strong><p>Записи в этой категории появятся после публикации.</p></div></div>}
      {filtered.length > 4 && <button type="button" className="button button-outline board-more" onClick={() => setExpanded(!expanded)}>{expanded ? "Свернуть" : "Показать ещё"}</button>}
    </div>
  </div>;
}

export function Share() {
  const [feedback, setFeedback] = useState("");
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        setFeedback("Ссылка скопирована");
      }
    } catch {
      setFeedback("Ссылку можно скопировать из адресной строки");
    }
  }
  return <div className="share"><button type="button" className="button button-outline" onClick={share}><Share2 size={17} />Поделиться</button><span role="status">{feedback}</span></div>;
}

export function Lightbox({ assets }: { assets: Media[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const asset = assets[index];
  if (!asset) return null;
  function move(delta: number) {
    setIndex((item) => (item + delta + assets.length) % assets.length);
  }
  return <><div className="gallery-grid">
    {assets.map((item, i) => <button type="button" key={item.id} onClick={() => { setIndex(i); dialog.current?.showModal(); }} aria-label={"Увеличить фото. " + item.alt}>
      <Image unoptimized src={"/media/" + item.id + "?thumb=1"} alt={item.alt} width={420} height={290} />
    </button>)}
  </div><dialog className="lightbox" ref={dialog} onKeyDown={(event) => { if (event.key === "ArrowLeft") move(-1); if (event.key === "ArrowRight") move(1); }}>
    <form method="dialog"><button className="lightbox-close" aria-label="Закрыть"><X /></button></form>
    <Image unoptimized src={"/media/" + asset.id} alt={asset.alt} width={asset.width} height={asset.height} />
    <div className="lightbox-caption"><button type="button" onClick={() => move(-1)} disabled={assets.length < 2}>Назад</button><span>{asset.alt}</span><button type="button" onClick={() => move(1)} disabled={assets.length < 2}>Далее</button></div>
  </dialog></>;
}
