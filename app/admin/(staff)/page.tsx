import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { entries, rows } from "@/lib/data";
import { displayDate, mayManage, sections, type Section } from "@/lib/model";
import { filterValue, type FiltersInput } from "@/components/public-ui";
import { Notice, operations } from "@/components/admin-ui";

export type Audit = {id:string;name:string|null;action:string;entity:string;created_at:Date};

export default async function Dashboard({ searchParams }: { searchParams: FiltersInput }) {
  const [staff, params] = await Promise.all([requireStaff(),searchParams]);
  const metrics = (await rows<{news:number;teams:number;coaches:number;matches:number;announcements:number}>(
    "SELECT (SELECT count(*)::int FROM news WHERE status='published' AND published_at<=now()) news," +
    "(SELECT count(*)::int FROM team WHERE status='published' AND published_at<=now()) teams," +
    "(SELECT count(*)::int FROM coach WHERE status='published' AND published_at<=now()) coaches," +
    "(SELECT count(*)::int FROM match m JOIN team t ON t.id=m.team_id WHERE m.status='published' AND m.published_at<=now() AND t.status='published' AND t.published_at<=now() AND m.category='upcoming' AND m.starts_at>=now()) matches," +
    "(SELECT count(*)::int FROM announcement WHERE status='published' AND published_at<=now() AND (starts_at IS NULL OR starts_at<=now()) AND (ends_at IS NULL OR ends_at>now())) announcements",
  ))[0];
  const editable = (Object.keys(sections) as Section[]).filter(key => mayManage(staff.role_id,key));
  const drafts = (await Promise.all(editable.map(async section => (await entries(section,true)).filter(e => e.status === "draft").map(e => ({ ...e,section })) ))).flat().sort((a,b) => +new Date(b.updated_at) - +new Date(a.updated_at)).slice(0,8);
  const activity = await rows<Audit>(
    "SELECT a.id,u.name,a.action,a.entity,a.created_at FROM audit_log a LEFT JOIN staff_user u ON u.id=a.actor_id WHERE $1 OR a.actor_id=$2 ORDER BY a.created_at DESC LIMIT 10",
    [staff.role_id === "admin",staff.id],
  );
  const labels = {news:"Новости",teams:"Команды",coaches:"Тренеры",matches:"Предстоящие матчи",announcements:"Активные объявления"} as const;
  const quick = editable.filter(key => ["news","announcements","teams","coaches","facilities"].includes(key)).slice(0,4);
  return <><h1>Панель управления</h1><Notice value={filterValue(params.notice)} />
    <div className="metrics">{Object.entries(metrics).map(([key,count]) => <article key={key}><strong>{count}</strong><span>{labels[key as keyof typeof labels]}</span></article>)}</div>
    {!!quick.length && <section className="admin-panel"><h2>Создать запись</h2><div className="link-row">{quick.map(key => <Link className="button button-outline" key={key} href={"/admin/" + key + "/new"}>{sections[key].title}</Link>)}</div></section>}
    <section className="admin-panel"><h2>Черновики</h2>{drafts.length ? <ul className="staff-list">{drafts.map(d => <li key={d.id}><Link href={"/admin/" + d.section + "/" + d.slug}>{d.title}</Link><small>{sections[d.section].title}</small></li>)}</ul> : <p>Черновиков пока нет.</p>}</section>
    <section className="admin-panel"><h2>Последние действия</h2>{activity.length ? <ul className="staff-list">{activity.map(log => <li key={log.id}><span>{operations[log.action] || log.action} · {sections[log.entity as Section]?.title || log.entity}{log.name && " · " + log.name}</span><small>{displayDate(log.created_at,true)}</small></li>)}</ul> : <p>Журнал пока пуст.</p>}</section>
  </>;
}
