import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { logout } from "@/lib/admin-actions";
import { mayManage, roleNames, sections } from "@/lib/model";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const tabs = [...Object.entries(sections).map(([key,value]) => [key,value.title]),["media","Медиатека"],["settings","Настройки"],["users","Пользователи"],["inquiries","Обращения"],["audit","Журнал действий"]];
  return <div className="admin-shell">
    <aside className="admin-sidebar"><Link className="admin-brand" href="/admin">ФК «Академия»<small>Панель управления</small></Link>
      <nav aria-label="Управление сайтом"><Link href="/admin">Обзор</Link>{tabs.filter(([key]) => mayManage(staff.role_id,key)).map(([key,label]) => <Link key={key} href={"/admin/" + key}>{label}</Link>)}</nav>
      <div className="admin-account"><strong>{staff.name}</strong><small>{roleNames[staff.role_id]}</small><Link href="/">Открыть сайт</Link><form action={logout}><button type="submit">Выйти</button></form></div>
    </aside><div className="admin-body">{children}</div>
  </div>;
}
