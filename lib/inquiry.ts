"use server";
import { z } from "zod";
import { settings } from "./data";
import { digest, limit, requestBucket } from "./auth";
import { query } from "./database.mjs";

const inquiry = z.object({
  name: z.string().trim().min(2).max(100),
  contact: z.string().trim().max(180).refine(input => z.email().safeParse(input).success || /^\+?[\d\s().-]{7,24}$/.test(input) && input.replace(/\D/g, "").length >= 7),
  message: z.string().trim().min(8).max(1500),
  consent: z.literal("on"),
});

export async function submitInquiry(_: { message: string; ok?: boolean }, form: FormData) {
  if (form.get("website")) return { message: "Обращение получено.", ok: true };
  const site = await settings();
  if (site.form_enabled !== "true" || !site.operator || !site.privacy) return { message: "Свяжитесь с клубом по телефону." };
  const item = inquiry.safeParse(Object.fromEntries(form));
  if (!item.success) return { message: "Проверьте имя, телефон или почту, сообщение и согласие." };
  const { name, contact, message } = item.data;
  if (!await limit("inquiry:ip:" + await requestBucket(), 20, 900) || !await limit("inquiry:contact:" + digest(contact.toLowerCase().replace(/[^\d\p{L}@.]/gu, "")), 3, 3600)) {
    return { message: "Слишком много обращений. Попробуйте позже или свяжитесь с клубом по телефону." };
  }
  await query("INSERT INTO inquiry(name,contact,message) VALUES($1,$2,$3)", [name,contact,message]);
  return { message: "Обращение получено. Клуб свяжется с вами по указанному контакту.", ok: true };
}
