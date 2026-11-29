import { timestamp } from "@/lib/data";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { adminFields, baseFields } from "@/lib/admin-fields";
import { entry, mediaList, rows } from "@/lib/data";
import { removeEntry, saveEntry, saveUser, uploadMedia } from "@/lib/admin-actions";
import { displayDate, isSection, roleNames, publicPath, sections, type Staff } from "@/lib/model";
import { ActionForm, ConfirmForm } from "@/components/admin-form";
import { editorOptions, Fields, Notice } from "@/components/admin-ui";
import { filterValue, type FiltersInput, Markdown, Picture, str } from "@/components/public-ui";

export default async function EditPage({ params,searchParams }: { params:Promise<{section:string;slug:string}>;searchParams:FiltersInput }) {
  const [{section,slug},filters] = await Promise.all([params,searchParams]);
  if (!isSection(section) && section !== "media" && section !== "users") notFound();
  const actor = await requireStaff(section);
  const create = slug === "new";
  const notice = <Notice value={filterValue(filters.notice)} />;
  if (section === "media") {
    if (actor.role_id === "editor") redirect("/admin?notice=denied");
    const item = (await mediaList()).find(media => media.id === slug);
    if (!item) notFound();
    return <><Link className="source" href="/admin/media">Медиатека</Link><h1>Заменить изображение</h1><section className="admin-panel">
      <Image unoptimized src={"/media/" + item.id + "?thumb=1"} alt={item.alt} width={280} height={180} />
      <ActionForm action={uploadMedia.bind(null,item.id)}>
        <label>Название<input name="name" defaultValue={item.name} required maxLength={180} /></label>
        <label>Описание для экранного диктора<input name="alt" defaultValue={item.alt} required maxLength={240} /></label>
        <label className="field-wide">Новый файл<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
      </ActionForm>
    </section></>;
  }
  if (section === "users") {
    if (!create && !z.uuid().safeParse(slug).success) notFound();
    if (slug === actor.id) redirect("/admin/users");
    const user = create ? undefined : (await rows<Staff>("SELECT id,login,email,name,role_id,active FROM staff_user WHERE id=$1",[slug]))[0];
    if (!create && !user) notFound();
    return <><Link className="source" href="/admin/users">Пользователи</Link><h1>{create ? "Новый пользователь" : user?.name}</h1><section className="admin-panel">
      <ActionForm action={saveUser.bind(null,user?.id || null)}>
        <label>Имя<input name="name" defaultValue={user?.name} required minLength={2} maxLength={100} /></label>
        <label>Логин<input name="login" defaultValue={user?.login} autoComplete="off" required minLength={3} maxLength={user ? 180 : 48} /></label>
        <label>Email (необязательно)<input name="email" type="email" defaultValue={user?.email || ""} maxLength={180} /></label>
        <label>Роль<select name="role_id" defaultValue={user?.role_id || "editor"}>{Object.entries(roleNames).map(([key,role]) => <option key={key} value={key}>{role}</option>)}</select></label>
        <label>{user ? "Новый пароль (необязательно)" : "Пароль"}<input name="password" type="password" autoComplete="new-password" minLength={14} maxLength={128} required={!user} /></label>
        <label className="check-label admin-check"><input name="active" type="checkbox" defaultChecked={user?.active ?? true} />Доступ разрешён</label>
      </ActionForm>
    </section></>;
  }
  if (!isSection(section)) notFound();
  const record = create ? undefined : await entry(section,slug,true);
  if (!create && !record) notFound();
  const prefix = "/admin/" + section;
  if (record && filters.preview === "1") return <><Link className="source" href={prefix + "/" + slug}>К редактированию</Link>
    <article className="admin-panel detail"><p className="overline">ПРЕДВАРИТЕЛЬНЫЙ ПРОСМОТР</p><h1>{record.title}</h1><p>{displayDate(record.published_at)}{record.author ? " · " + record.author : ""}</p>
      {record.media_id && <figure className="detail-photo"><Picture id={record.media_id} alt={record.media_alt || record.title} /></figure>}
      <p>{str(record.summary)}</p><Markdown>{str(record.body)}</Markdown>
    </article></>;
  const fields = [...baseFields(section),...adminFields[section]];
  const options = await editorOptions(fields,record);
  return <><Link className="source" href={prefix}>{sections[section].title}</Link>
    <div className="admin-heading"><h1>{record?.title || "Новая запись"}</h1>{record && <div className="link-row">
      <Link className="button button-outline" href={prefix + "/" + slug + "?preview=1"}>Предпросмотр</Link>
      {record.status === "published" && +new Date(record.published_at) <= await timestamp() && <Link className="button button-outline" href={publicPath(section,slug)}>Открыть на сайте</Link>}
    </div>}</div>{notice}
    <section className="admin-panel"><ActionForm action={saveEntry.bind(null,section,record?.id || null)}><Fields fields={fields} {...options} /></ActionForm>
      {record && <ConfirmForm action={removeEntry.bind(null,section,record.id)} />}
    </section>
  </>;
}
