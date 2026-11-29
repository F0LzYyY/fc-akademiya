import Link from "next/link";
import { MapPin, Send } from "lucide-react";
import type { Settings } from "@/lib/model";
import { crestSource, siteNavigation } from "@/lib/site";
import { Menu } from "./interaction";
import { Picture, tel } from "./public-ui";

function Brand({ site }: { site: Settings }) {
  return <Link href="/" className="club-brand" aria-label={(site.club_name || "ФК Академия") + ", главная"}>
    <span className="club-brand-crest" data-default={!site.logo || undefined}><Picture id={site.logo} src={crestSource} alt="" /></span>
    <span><span className="club-brand-name">{site.club_name}</span><small>{site.city}</small></span>
  </Link>;
}

export function Header({ site }: { site: Settings }) {
  return <header className="club-header">
    <div className="wrap club-header-top">
      <Brand site={site} />
      <div className="club-header-actions">
        {site.telegram && <a className="club-social" href={site.telegram} aria-label="Telegram клуба"><Send size={18} /></a>}
        <Link className="button button-green club-cta" href="/contacts#join">{site.cta_label || "Записаться на просмотр"}</Link>
      </div>
    </div>
    <div className="club-navigation"><div className="wrap"><Menu routes={siteNavigation(site)} telegram={site.telegram} cta={site.cta_label} /></div></div>
  </header>;
}

export function Footer({ site }: { site: Settings }) {
  return <footer className="club-footer"><div className="wrap">
    <div className="footer-grid">
      <div><Brand site={site} /><p className="footer-location">{site.city}, {site.region}</p></div>
      <nav className="footer-nav" aria-label="Разделы сайта">
        {siteNavigation(site).map(([path,label]) => <Link key={path} href={path}>{label}</Link>)}
      </nav>
      <div className="footer-contact">
        {site.phone && <a href={tel(site.phone)}>{site.phone}</a>}
        {site.address && (site.map ? <a href={site.map}><MapPin size={16} />{site.address}</a> : <span>{site.address}</span>)}
        {site.telegram && <a href={site.telegram}><Send size={16} />Telegram клуба</a>}
      </div>
    </div>
    <div className="footer-end"><span>© {new Date().getFullYear()} {site.club_name}</span><Link href="/privacy">Политика обработки персональных данных</Link></div>
  </div></footer>;
}
