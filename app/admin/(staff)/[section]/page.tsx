import { timestamp } from "@/lib/data";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { entries, mediaList, rows } from "@/lib/data";
import { displayDate, isSection, publication, roleNames, sections, type Staff } from "@/lib/model";
import { manageInquiry, removeMedia, uploadMedia } from "@/lib/admin-actions";
import { ActionForm, ConfirmForm } from "@/components/admin-form";
import { SiteSettingsForm } from "@/components/site-settings";
import { Notice, operations } from "@/components/admin-ui";
import { filterValue, type FiltersInput } from "@/components/public-ui";

type Props = { params:Promise<{section:string}>;searchParams:FiltersInput };
const independent = ["media","settings","users","inquiries","audit"];


export default async function AdminSection({ params,searchParams }: Props) {
  const [{section},filters] = await Promise.all([params,searchParams]);
  if (!isSection(section) && !independent.includes(section)) notFound();
  const actor = await requireStaff(section);
  const notice = <Notice value={filterValue(filters.notice)} />;

  if (section === "media") {
    const media = await mediaList();
    return <><h1>Медиатека</h1>{notice}
      <section className="admin-panel"><h2>Загрузить изображение</h2><p>JPEG, PNG или WebP, до 8 МБ.</p>
        <ActionForm action={uploadMedia.bind(null,null)} label="Загрузить">
          <label>Название<input name="name" required maxLength={180} /></label>
          <label>Описание для экранного диктора<input name="alt" required maxLength={240} /></label>
          <label className="field-wide">Файл<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required /></label>
        </ActionForm>
      </section>
      <div className="admin-media-grid">{media.map(asset => <article key={asset.id} className="admin-panel">
        <Image unoptimized src={"/media/" + asset.id + "?thumb=1"} alt={asset.alt} width={280} height={180} />
        <h3>{asset.name}</h3><p>{asset.alt}</p>
        {actor.role_id !== "editor" && <><Link className="source" href={"/admin/media/" + asset.id}>Редактировать или заменить</Link><ConfirmForm action={removeMedia.bind(null,asset.id)} /></>}
      </article>)}</div>
    </>;
  }
  if (section === "settings") return <><h1>Настройки сайта</h1>{notice}<section className="admin-panel"><SiteSettingsForm /></section></>;
  if (section === "users") {
    const users = await rows<Staff>("SELECT id,login,email,name,role_id,active FROM staff_user ORDER BY name");
    return <><div className="admin-heading"><h1>Пользователи</h1><Link className="button button-green" href="/admin/users/new">Добавить</Link></div>{notice}<div className="admin-panel">
      <ul className="staff-list">{users.map(user => <li key={user.id}>{user.id === actor.id ? <span>{user.name} (вы)</span> : <Link href={"/admin/users/" + user.id}>{user.name}</Link>}<span>{user.login}</span><small>{roleNames[user.role_id]}{!user.active && " · отключён"}</small></li>)}</ul>
    </div></>;
  }
  if (section === "inquiries") {
    const messages = await rows<{id:string;name:string;contact:string;message:string;consent_at:Date;processed:boolean}>("SELECT * FROM inquiry ORDER BY consent_at DESC");
    return <><h1>Обращения</h1>{notice}{messages.length ? messages.map(item => <article key={item.id} className="admin-panel">
      <h2>{item.name}</h2><p>{item.contact} · {displayDate(item.consent_at,true)}</p><p className="inquiry-message">{item.message}</p>
      <form className="link-row" action={manageInquiry.bind(null,item.id)}>
        {item.processed ? <span className="status-chip">Обработано</span> : <button className="button button-green" name="intent" value="process">Отметить обработанным</button>}
        <button className="button button-outline" name="intent" value="delete">Удалить обращение</button>
      </form>
    </article>) : <p>Обращений пока нет.</p>}</>;
  }
  if (section === "audit") {
    const page = Math.min(10000,Math.max(1,Math.floor(Number(filterValue(filters.page)) || 1)));
    const result = await rows<{id:string;name:string|null;action:string;entity:string;record_id:string|null;created_at:Date}>("SELECT a.*,u.name FROM audit_log a LEFT JOIN staff_user u ON u.id=a.actor_id ORDER BY a.created_at DESC,a.id LIMIT 51 OFFSET $1", [(page-1)*50]);
    return <><h1>Журнал действий</h1><div className="admin-panel">{result.length ? <ul className="staff-list">{result.slice(0,50).map(item => <li key={item.id}><span>{item.name || "Консоль"} · {operations[item.action] || item.action} · {isSection(item.entity) ? sections[item.entity].title : item.entity}</span><small>{displayDate(item.created_at,true)}</small></li>)}</ul> : <p>Записей пока нет.</p>}
      {(page > 1 || result.length > 50) && <nav className="pagination">{page > 1 && <Link href={"/admin/audit?page=" + (page-1)}>Предыдущая</Link>}{result.length > 50 && <Link href={"/admin/audit?page=" + (page+1)}>Следующая</Link>}</nav>}
    </div></>;
  }
  if (!isSection(section)) notFound();
  const [records, now] = await Promise.all([entries(section,true), timestamp()]);
  return <><div className="admin-heading"><h1>{sections[section].title}</h1><Link className="button button-green" href={"/admin/" + section + "/new"}>Добавить</Link></div>{notice}
    <section className="admin-panel">{records.length ? <ul className="staff-list">{records.map(record => {
      const future = record.status === "published" && +new Date(record.published_at) > now;
      const expired = section === "announcements" && record.status === "published" && record.ends_at && +new Date(record.ends_at) <= now;
      return <li key={record.id}><Link href={"/admin/" + section + "/" + record.slug}>{record.title}</Link><span className="status-chip">{expired ? "Срок истёк" : future ? "Запланировано" : publication[record.status]}</span><small>{displayDate(record.published_at)}</small></li>;
    })}</ul> : <p>В разделе пока нет записей.</p>}</section>
  </>;
}
