import { pageText } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { entries, settings } from "@/lib/data";
import { equipment, facilities } from "@/lib/model";
import { Cards, Empty, filterValue, Filters, type FiltersInput, Galleries, Markdown, OfficialSource, optionEntries, PageHeading, Pick, Picture, str, tel } from "@/components/public-ui";

export async function generateMetadata(): Promise<Metadata> {
  const { title, intro } = pageText(await settings(),"infrastructure");
  return { title, description:intro, alternates:{canonical:"/infrastructure"} };
}
export default async function Infrastructure({ searchParams }: { searchParams: FiltersInput }) {
  const [places, gear, galleries, site, filter] = await Promise.all([entries("facilities"),entries("equipment"),entries("galleries"),settings(),searchParams]);
  const galleryFacility = filterValue(filter.place);
  const galleryCategory = filterValue(filter.category);
  const photos = galleries.filter(g => !g.team_id && !g.news_id && !g.match_id && (g.facility_id || g.category === "infrastructure"));
  const galleryCategories = Array.from(new Set(photos.map(g => g.category).filter(Boolean))).map(value => ({ id: value!, title: value === "infrastructure" ? "Инфраструктура" : value! }));
  const fields = { field_type: "Тип поля", dimensions: "Размеры", surface: "Покрытие", lighting: "Освещение", winter: "Зимние занятия", changing: "Раздевалки", showers: "Душевые и санитарные помещения", extra_rooms: "Дополнительные помещения", accessibility: "Доступность", stands: "Трибуны", usage: "Использование", ownership: "Статус объекта" };
  return <><PageHeading {...pageText(site,"infrastructure")} /><section className="section"><div className="wrap">
    {Object.entries(facilities).map(([key,label]) => {
      const items = places.filter(place => place.category === key);
      return <section className="stack-section" key={key}><h2>{label}</h2>
        {items.length ? items.map(place => <article className="facility-card" key={place.id} id={place.slug}>
          {(place.media_id || key === "arena" && site.facility_image) && <div className="facility-photo"><Picture id={place.media_id || (key === "arena" ? site.facility_image : undefined)} alt={place.media_alt || "Крытое футбольное поле"} /></div>}
          <div><h3>{place.title}</h3>{place.address && <p>{str(place.address)}</p>}<Markdown>{str(place.body || place.summary)}</Markdown>
            <dl className="facts">{Object.entries(fields).filter(([field]) => place[field]).map(([field,label]) => <div key={field}><dt>{label}</dt><dd>{str(place[field])}</dd></div>)}</dl>
            <div className="link-row">{place.map_url && <a className="button button-green" href={str(place.map_url)}>Как добраться</a>}{place.phone && <a className="button button-outline" href={tel(str(place.phone)!)}>{str(place.phone)}</a>}</div>
            <OfficialSource url={str(place.source_url)} />
          </div>
        </article>) : <Empty />}
      </section>;
    })}
    <section className="stack-section"><h2>Тренировочное оборудование</h2><Cards section="equipment" items={gear.filter(g => g.category === "inventory")} categories={equipment} /></section>
    <section className="stack-section"><h2>Футбольная экипировка</h2><Cards section="equipment" items={gear.filter(g => g.category !== "inventory")} categories={equipment} /><Link className="source" href="/equipment">Весь каталог</Link></section>
    <section className="stack-section" id="gallery"><h2>Фотогалерея</h2><Filters reset="/infrastructure#gallery"><Pick title="Объект" name="place" value={galleryFacility} options={optionEntries(places)} /><Pick title="Категория" name="category" value={galleryCategory} options={galleryCategories} /></Filters>
      <Galleries items={photos.filter(g => (!galleryFacility || g.facility_id === galleryFacility) && (!galleryCategory || g.category === galleryCategory))} empty />
    </section>
  </div></section></>;
}
