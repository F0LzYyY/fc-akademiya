import type { Field } from "@/lib/admin-fields";
import { categories, entries, mediaList, rows } from "@/lib/data";
import { timeZone, type Entry, type Media, type Option } from "@/lib/model";
import { MarkdownEditor, MediaPicker } from "./admin-form";

export const notices: Record<string,string> = { saved:"Изменения сохранены.", deleted:"Запись удалена.", linked:"Удаление не выполнено. Проверьте связанные записи.", denied:"Для этой операции нужны другие права." };
export const operations: Record<string,string> = { create:"Создание", update:"Редактирование", published:"Публикация", draft:"Снятие с публикации", archived:"Архивирование", delete:"Удаление", reset:"Смена пароля", process:"Обработка" };

export function Notice({ value }: { value?: string }) {
  return value && Object.hasOwn(notices,value) ? <p role="status" className={"notice " + (["linked","denied"].includes(value) ? "notice-error" : "")}>{notices[value]}</p> : null;
}

const localTime = (value: Date | string) => new Intl.DateTimeFormat("sv-SE", { year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone }).format(new Date(value)).replace(" ","T");

export function Fields({ fields, record, relations, assets }: {
  fields: Field[]; record?: Entry; relations: Record<string, Option[]>; assets: Media[];
}) {
  return <>{fields.map(field => {
    const current = record?.[field.key];
    const initial = typeof current === "string" ? current : "";
    if (field.kind === "check") return <label className="check-label admin-check" key={field.key}><input type="checkbox" name={field.key} defaultChecked={!!current} />{field.title}</label>;
    if (field.kind === "markdown") return <MarkdownEditor key={field.key} name={field.key} title={field.title} initial={initial} assets={assets} />;
    if (field.kind === "media") return <MediaPicker key={field.key} name={field.key} title={field.title} assets={assets} initial={initial} />;
    if (field.kind === "long") return <label className="field-wide" key={field.key}>{field.title}<textarea rows={4} name={field.key} defaultValue={initial} maxLength={50000} /></label>;
    if (field.kind === "multi") {
      const chosen = new Set((initial || "").split(","));
      return <fieldset className="field-wide multi" key={field.key}><legend>{field.title}</legend>
        {(relations[field.key] || []).length ? (relations[field.key] || []).map(option => <label key={option.id} className="check-label"><input type="checkbox" name={field.key} value={option.id} defaultChecked={chosen.has(option.id)} />{option.title}</label>) : <p>Связанные записи появятся после добавления.</p>}
      </fieldset>;
    }
    if (field.kind === "select" || field.kind === "relation") {
      const choices = field.choices ? Object.entries(field.choices).map(([id,title]) => ({id,title})) : relations[field.key] || [];
      return <label key={field.key}>{field.title}<select name={field.key} defaultValue={initial || (field.key === "status" ? "draft" : "")} required={field.required}>
        {!choices.some(choice => choice.id === "") && <option value="">Выберите значение</option>}{choices.map(option => <option key={option.id} value={option.id}>{option.title}</option>)}
      </select></label>;
    }
    const initialValue = field.kind === "date" ? current ? localTime(current as Date) : field.key === "published_at" ? localTime(new Date()) : "" : current == null ? "" : String(current);
    return <label key={field.key}>{field.title}<input name={field.key} type={field.kind === "date" ? "datetime-local" : field.kind === "number" ? "number" : field.kind === "url" ? "url" : "text"}
      required={field.required} defaultValue={initialValue} min={field.min} max={field.max} maxLength={field.kind === "url" ? 1000 : 300} /></label>;
  })}</>;
}

export async function editorOptions(fields: Field[], record?: Entry) {
  const wantMedia = fields.some(field => ["markdown","media"].includes(field.kind || "") || field.relation === "media");
  const assets = wantMedia ? await mediaList() : [];
  const relations = Object.fromEntries(await Promise.all(fields.filter(field => field.relation).map(async field => {
    const relation = field.relation!;
    let options: Option[];
    if (relation === "media") options = assets.map(item => ({ id:item.id,title:item.name }));
    else if (relation === "categories") options = await categories();
    else options = (await entries(relation,true)).map(({id,title,status,season}) => ({id,title:title + (season ? " · " + season : "") + (status !== "published" ? " · черновик/архив" : "")}));
    return [field.key,options] as const;
  })));
  const value = record ? { ...record } : undefined;
  if (value && record) {
    if (fields.some(f => f.key === "coaches")) value.coaches = (await rows<{ coach_id:string }>("SELECT coach_id FROM team_coach WHERE team_id=$1",[record.id])).map(link => link.coach_id).join(",");
    if (fields.some(f => f.key === "teams")) value.teams = (await rows<{ team_id:string }>("SELECT team_id FROM team_coach WHERE coach_id=$1",[record.id])).map(link => link.team_id).join(",");
    if (fields.some(f => f.key === "assets")) value.assets = (await rows<{ media_id:string }>("SELECT media_id FROM gallery_asset WHERE gallery_id=$1 ORDER BY position",[record.id])).map(link => link.media_id).join(",");
  }
  return { assets,relations,record:value };
}
