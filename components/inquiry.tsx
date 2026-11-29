"use client";
import { startTransition, useActionState } from "react";
import Link from "next/link";
import { submitInquiry } from "@/lib/inquiry";
export function InquiryForm() {
  const [state, action, pending] = useActionState(submitInquiry, { message: "" });
  return <>
    {!state.ok && <form action={action} className="inquiry-form" onSubmit={event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      startTransition(() => action(values));
    }}>
      <label>Ваше имя<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
      <label>Телефон или почта<input name="contact" required maxLength={180} /></label>
      <label>Сообщение<textarea name="message" rows={4} required minLength={8} maxLength={1500} /></label>
      <label className="visually-hidden" aria-hidden="true">Сайт<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <label className="check-label"><input type="checkbox" name="consent" required /><span>Я согласен на обработку данных по <Link href="/privacy">политике клуба</Link>.</span></label>
      <button className="button button-lime" disabled={pending}>{pending ? "Отправка…" : "Отправить обращение"}</button>
    </form>}
    <p role="status">{state.message}</p>
  </>;
}
