"use client";

import Image from "next/image";
import { useActionState, useRef, useState, startTransition } from "react";
import type { FormState } from "@/lib/admin-actions";
import type { Media } from "@/lib/model";

export function ActionForm({ action, children, label = "Сохранить", layout = true }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: React.ReactNode; label?: string; layout?: boolean;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return <form className={layout ? "edit-form" : "simple-form"} action={submit} onSubmit={event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    startTransition(() => submit(values));
  }}>
    {children}
    <div className="form-controls"><button type="submit" className="button button-green" disabled={pending}>{pending ? "Сохранение…" : label}</button>
      {state.error && <p role="alert" className="form-error">{state.error}</p>}
      {state.saved && <p role="status" className="form-success">{state.saved}</p>}
    </div>
  </form>;
}

export function MediaPicker({ name, title, assets, initial }: { name: string; title: string; assets: Media[]; initial?: string }) {
  const [selected, setSelected] = useState(initial || "");
  const photo = assets.find(item => item.id === selected);
  return <label className="media-picker">{title}<select name={name} value={selected} onChange={event => setSelected(event.target.value)}>
    <option value="">Без изображения</option>{assets.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select>{photo && <Image unoptimized src={"/media/" + photo.id + "?thumb=1"} width={120} height={72} alt={photo.alt} />}</label>;
}

export function MarkdownEditor({ name, title, initial, assets }: { name: string; title: string; initial?: string; assets: Media[] }) {
  const input = useRef<HTMLTextAreaElement>(null);
  function insert(prefix: string, suffix = "", placeholder = "") {
    const target = input.current;
    if (!target) return;
    const { selectionStart, selectionEnd, value } = target;
    const content = value.slice(selectionStart,selectionEnd) || placeholder;
    target.setRangeText(prefix + content + suffix,selectionStart,selectionEnd,"end");
    target.focus();
  }
  return <div className="field-wide markdown-editor">
    <label htmlFor={"edit-" + name}>{title}</label>
    <div className="editor-toolbar" role="group" aria-label="Форматирование">
      <button type="button" onClick={() => insert("\n## ","\n","Заголовок")}>Заголовок</button>
      <button type="button" onClick={() => insert("**","**","Текст")}>Жирный</button>
      <button type="button" onClick={() => insert("\n- ","\n","Пункт")}>Список</button>
      <button type="button" onClick={() => insert("[","](https://example.org)","Название ссылки")}>Ссылка</button>
      <select aria-label="Вставить фото" defaultValue="" onChange={event => {
        const asset = assets.find(item => item.id === event.target.value);
        if (asset) insert("\n![" + asset.alt.replace(/[\[\]]/g,"") + "](/media/" + asset.id + ")\n");
        event.target.value = "";
      }}><option value="">Вставить фото</option>{assets.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}</select>
    </div>
    <textarea ref={input} id={"edit-" + name} name={name} rows={10} defaultValue={initial} maxLength={50000} />
  </div>;
}

export function ConfirmForm({ action, label = "Удалить" }: { action: (form: FormData) => Promise<void>; label?: string }) {
  return <details className="delete-form"><summary>{label}</summary><form action={action}>
    <label className="check-label"><input name="confirm" value="yes" type="checkbox" required />Подтверждаю удаление</label>
    <button type="submit" className="button button-danger">Удалить запись</button>
  </form></details>;
}
