import { pageText } from "@/lib/site";
import type { Metadata } from "next";
import { MapPin, Phone, Send, Mail } from "lucide-react";
import Link from "next/link";
import { entries, settings } from "@/lib/data";
import { PageHeading, str, tel } from "@/components/public-ui";
import { InquiryForm } from "@/components/inquiry";
export async function generateMetadata(): Promise<Metadata> {
  const { title, intro } = pageText(await settings(),"contacts");
  return { title, description:intro, alternates:{canonical:"/contacts"} };
}
export default async function Contacts() {
  const [site, facilities] = await Promise.all([settings(), entries("facilities")]);
  return <><PageHeading {...pageText(site,"contacts")} /><section className="section"><div className="wrap contacts-grid">
    <div><h2>Связь с клубом</h2><div className="contact-list">
      {site.phone && <a href={tel(site.phone)}><Phone size={21} />{site.phone}</a>}
      {site.telegram && <a href={site.telegram}><Send size={21} />Telegram клуба</a>}
      {site.email && <a href={"mailto:" + site.email}><Mail size={21} />{site.email}</a>}
    </div><h2>Спортивные объекты</h2><div className="contact-list">{facilities.filter(place => place.address).map(place =>
      <article key={place.id}><MapPin size={21} /><div><strong>{place.title}</strong><p>{str(place.address)}</p>{place.map_url && <a href={str(place.map_url)}>Открыть карту</a>}</div></article>)}
      {!facilities.some(place => place.address) && site.address && <article><MapPin size={21} />{site.map ? <a href={site.map}>{site.address}</a> : site.address}</article>}
    </div></div>
    <div className="join-card" id="join"><h2>{site.contacts_join_title || "Запись на просмотр"}</h2><p>{site.join}</p>{site.form_enabled === "true" && site.operator && site.privacy ? <InquiryForm /> : <div className="link-row">{site.phone && <a className="button button-lime" href={tel(site.phone)}>Позвонить</a>}{site.telegram && <a className="button button-glass" href={site.telegram}>Telegram клуба</a>}</div>}<Link href="/privacy" className="source">Обработка персональных данных</Link></div>
  </div></section></>;
}
