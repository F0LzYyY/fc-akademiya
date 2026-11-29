"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp, { type OutputInfo } from "sharp";
import { z } from "zod";
import { endSession, digest, limit, requestBucket, requireStaff, startSession } from "./auth";
import { adminFields, baseFields, type Field } from "./admin-fields";
import { query, transaction } from "./database.mjs";
import { rows } from "./data";
import { isSection, sections, siteFields, type SiteKey, type Staff } from "./model";
import { isLogin, normalizeLogin, usernamePattern } from "./credentials.mjs";
import { hexColor } from "./site";
import { passwordHash, validPassword } from "./password.mjs";

export type FormState = { error?: string; saved?: string };
const uuid = z.uuid();
const email = z.email().max(180);
const date = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const identifier = normalizeLogin(form.get("login"));
  const password = String(form.get("password") || "");
  const invalid = { error: "Проверьте логин и пароль." };
  if (!isLogin(identifier) || !password || password.length > 128) return invalid;
  if (!await limit("login:ip:" + await requestBucket(), 45, 900) ||
      !await limit("login:id:" + digest(identifier), 8, 900)) return { error: "Слишком много попыток. Повторите через 15 минут." };

  const user = (await rows<Staff & { password_hash: string }>("SELECT * FROM staff_user WHERE login=$1 AND active", [identifier]))[0];
  if (!await validPassword(password, user?.password_hash) || !user) return invalid;
  await query("DELETE FROM rate_limit WHERE key=$1", ["login:id:" + digest(identifier)]);
  await startSession(user.id);
  redirect("/admin");
}
export async function logout() {
  await endSession();
  redirect("/admin/login");
}

function validUrl(value: string) {
  try {
    const url = new URL(value);
    return ["https:","http:"].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}

function parse(field: Field, form: FormData) {
  if (field.kind === "check") return form.get(field.key) === "on";
  const value = String(form.get(field.key) || "").trim();
  if (!value) {
    if (field.required) throw new Error("Заполните поле «" + field.title + "».");
    return field.key === "priority" ? 0 : null;
  }
  let schema: z.ZodType = z.string().max(field.kind === "long" || field.kind === "markdown" ? 50000 : 300);
  if (field.kind === "date") schema = z.string().regex(date).refine(input => !isNaN(+new Date(input + ":00+04:00")));
  if (field.kind === "url") schema = z.string().max(1000).refine(validUrl);
  if (field.kind === "number") schema = z.coerce.number().int().min(field.min || 0).max(field.max || 1000);
  if (field.kind === "select") schema = z.string().refine(input => Object.hasOwn(field.choices || {},input));
  if (field.kind === "media" || field.kind === "relation") schema = field.relation === "categories" ? z.string().regex(/^[a-z-]+$/) : uuid;
  if (field.key === "slug") schema = z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).refine(input => input !== "new");
  const result = schema.safeParse(value);
  if (!result.success) throw new Error("Проверьте поле «" + field.title + "».");
  return field.kind === "date" ? value + ":00+04:00" : result.data;
}

function multi(field: string, form: FormData) {
  const result = z.array(uuid).max(100).safeParse(Array.from(new Set(form.getAll(field))));
  if (!result.success) throw new Error("Проверьте список связанных записей.");
  return result.data;
}

function formatProblem(error: unknown) {
  const code = (error as { code?: string }).code;
  if (code === "23505") return "Запись с таким адресом, логином или email уже есть.";
  if (code === "23503") return "Запись связана с другими данными. Проверьте выбранные связи.";
  if (code === "23514") return "Проверьте даты, статус и значения полей.";
  console.error("Administrative write failed:", code || (error instanceof Error ? error.name : "unknown"));
  return "Сохранить изменения не удалось.";
}

export async function saveEntry(section: string, id: string | null, _: FormState, form: FormData): Promise<FormState> {
  if (!isSection(section)) return { error: "Раздел не найден." };
  const user = await requireStaff(section);
  if (id && !uuid.safeParse(id).success) return { error: "Запись не найдена." };
  const fields = [...baseFields(section),...adminFields[section]];
  let values: Record<string, unknown>;
  let links: Record<string,string[]>;
  try {
    values = Object.fromEntries(fields.filter(f => f.kind !== "multi").map(field => [field.key,parse(field,form)]));
    links = Object.fromEntries(fields.filter(f => f.kind === "multi").map(field => [field.key,multi(field.key,form)]));
    if (section === "matches" && values.category === "completed" && (values.score_for === null || values.score_against === null)) throw new Error("Укажите оба значения счёта.");
    if (values.starts_at && values.ends_at && String(values.starts_at) > String(values.ends_at)) throw new Error("Окончание должно быть позже начала.");
    if (section === "galleries" && [values.facility_id,values.team_id,values.news_id,values.match_id].filter(Boolean).length > 1) throw new Error("Выберите одну основную связь для галереи.");
  } catch (error) {
    return { error: (error as Error).message };
  }
  values.slug ||= randomUUID().slice(0,12);
  const table = sections[section].table;
  let savedSlug = String(values.slug);
  try {
    await transaction(async client => {
      const names = Object.keys(values);
      const previous = id ? (await client.query("SELECT slug,status FROM " + table + " WHERE id=$1 FOR UPDATE", [id])).rows[0] : null;
      if (id && !previous) throw new Error("Missing row");
      const parameters = Object.values(values);
      const placeholders = names.map((_,i) => "$" + (i+1));
      const result = id
        ? await client.query("UPDATE " + table + " SET " + names.map((name,i) => name+"="+placeholders[i]).join(",") + ",updated_at=now() WHERE id=$"+(parameters.length+1)+" RETURNING id,slug", [...parameters,id])
        : await client.query("INSERT INTO " + table + " (" + names.join(",") + ") VALUES (" + placeholders.join(",") + ") RETURNING id,slug", parameters);
      const saved = result.rows[0];
      savedSlug = saved.slug;
      if (links.coaches) {
        await client.query("DELETE FROM team_coach WHERE team_id=$1", [saved.id]);
        await client.query("INSERT INTO team_coach(team_id,coach_id) SELECT $1,unnest($2::uuid[])", [saved.id,links.coaches]);
      }
      if (links.teams) {
        await client.query("DELETE FROM team_coach WHERE coach_id=$1", [saved.id]);
        await client.query("INSERT INTO team_coach(coach_id,team_id) SELECT $1,unnest($2::uuid[])", [saved.id,links.teams]);
      }
      if (links.assets) {
        await client.query("DELETE FROM gallery_asset WHERE gallery_id=$1", [saved.id]);
        await client.query("INSERT INTO gallery_asset(gallery_id,media_id,position) SELECT $1,media_id,position FROM unnest($2::uuid[]) WITH ORDINALITY AS files(media_id,position)", [saved.id,links.assets]);
      }
      const action = previous ? previous.status !== values.status ? String(values.status) : "update" : "create";
      await client.query("INSERT INTO audit_log(actor_id,action,entity,record_id) VALUES($1,$2,$3,$4)", [user.id,action,section,saved.id]);
    });
  } catch (error) { return { error: formatProblem(error) }; }
  revalidatePath("/", "layout");
  redirect("/admin/" + section + "/" + savedSlug + "?notice=saved");
}

export async function removeEntry(section: string, id: string, form: FormData) {
  const user = await requireStaff(section);
  if (!isSection(section) || !uuid.safeParse(id).success || form.get("confirm") !== "yes") return;
  const path = "/admin/" + section;
  let notice = "deleted";
  try {
    await transaction(async client => {
      const result = await client.query("DELETE FROM " + sections[section].table + " WHERE id=$1 RETURNING id", [id]);
      if (result.rows.length) await client.query("INSERT INTO audit_log(actor_id,action,entity,record_id) VALUES($1,'delete',$2,$3)", [user.id,section,id]);
    });
  } catch (error) { formatProblem(error); notice = "linked"; }
  revalidatePath("/", "layout");
  redirect(path + "?notice=" + notice);
}

const mediaKeys: SiteKey[] = ["hero_image","facility_image","logo"];

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireStaff("settings");
  const updates: { key: SiteKey; value: string; asset: string | null }[] = [];
  const enable = form.get("form_enabled") === "on";
  if (enable && (!String(form.get("operator") || "").trim() || String(form.get("privacy") || "").trim().length < 40 || String(form.get("privacy")).includes("готовится к публикации"))) {
    return { error: "Перед включением формы заполните сведения об операторе и опубликуйте согласованный текст политики." };
  }
  for (const key of Object.keys(siteFields) as SiteKey[]) {
    const value = key === "form_enabled" ? String(enable) : String(form.get(key) || "").trim();
    const asset = mediaKeys.includes(key) && value ? value : null;
    if (key.startsWith("brand_") && !hexColor.test(value)) return { error:"Проверьте значение «" + siteFields[key] + "»." };
    if (key.startsWith("nav_") && value.length > 30) return { error:"Название пункта меню должно содержать до 30 символов." };
    if (key === "home_feature" && value && !uuid.safeParse(value).success) return { error:"Проверьте выбранную главную новость." };
    if (value.length > 30000 || (asset && !uuid.safeParse(asset).success) || (value && ["telegram","map","history_source","competition_source"].includes(key) && !validUrl(value)) || (key === "email" && value && !email.safeParse(value).success)) {
      return { error: "Проверьте поле «" + siteFields[key] + "»." };
    }
    if (["club_name","city"].includes(key) && (!value || value.length > 70)) return { error:"Укажите «" + siteFields[key] + "» (до 70 символов)." };
    updates.push({ key, value: asset ? "" : value, asset });
  }
  try {
    await transaction(async client => {
      for (const { key,value,asset } of updates) await client.query("INSERT INTO site_settings(key,value,media_id) VALUES($1,$2,$3) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,media_id=EXCLUDED.media_id", [key,value,asset]);
      await client.query("INSERT INTO audit_log(actor_id,action,entity) VALUES($1,'update','settings')", [user.id]);
    });
  } catch (error) { return { error: formatProblem(error) }; }
  revalidatePath("/", "layout");
  return { saved:"Настройки сохранены." };
}

export async function uploadMedia(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireStaff("media");
  if (id && user.role_id === "editor") return { error:"Замена общих материалов доступна контент-менеджеру." };
  if (!await limit("upload:" + user.id, 30, 600)) return { error:"Лимит загрузок исчерпан. Повторите через 10 минут." };
  if (id && !uuid.safeParse(id).success) return { error:"Изображение не найдено." };
  const file = form.get("photo");
  const alt = String(form.get("alt") || "").trim();
  const name = String(form.get("name") || "").trim();
  if (!name || name.length > 180 || !alt || alt.length > 240) return { error:"Укажите название и описание изображения." };
  if (!(file instanceof File) || (!id && !file.size) || file.size > 8 * 1024 * 1024) return { error:"Выберите изображение размером до 8 МБ." };
  let photo: { data: Buffer; info: OutputInfo } | undefined;
  let thumbnail: Buffer | undefined;
  if (file.size) {
    try {
      const parser = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 32_000_000, failOn: "warning" });
      const info = await parser.metadata();
      if (!["jpeg","png","webp"].includes(info.format || "") || (info.pages || 1) > 1) return { error:"Допустимые форматы: JPEG, PNG и WebP без анимации." };
      [photo,thumbnail] = await Promise.all([
        parser.clone().autoOrient().resize({ width:1800,height:1800,fit:"inside",withoutEnlargement:true }).webp({ quality:85 }).toBuffer({ resolveWithObject:true }),
        parser.clone().autoOrient().resize({ width:460,height:460,fit:"inside",withoutEnlargement:true }).webp({ quality:75 }).toBuffer(),
      ]);
    } catch { return { error:"Файл не удалось прочитать. Проверьте формат и размер изображения." }; }
  }
  try {
    await transaction(async client => {
      const result = id
        ? photo ? await client.query("UPDATE media_asset SET name=$2,alt=$3,width=$4,height=$5,photo=$6,thumbnail=$7 WHERE id=$1 RETURNING id", [id,name,alt,photo.info.width,photo.info.height,photo.data,thumbnail])
          : await client.query("UPDATE media_asset SET name=$2,alt=$3 WHERE id=$1 RETURNING id", [id,name,alt])
        : await client.query("INSERT INTO media_asset(name,alt,width,height,photo,thumbnail) VALUES($1,$2,$3,$4,$5,$6) RETURNING id", [name,alt,photo!.info.width,photo!.info.height,photo!.data,thumbnail]);
      if (!result.rows.length) throw new Error("Missing media");
      await client.query("INSERT INTO audit_log(actor_id,action,entity,record_id) VALUES($1,$2,'media',$3)", [user.id,id ? "update" : "create",result.rows[0].id]);
    });
  } catch (error) { return { error:formatProblem(error) }; }
  revalidatePath("/", "layout");
  redirect("/admin/media?notice=saved");
}

export async function removeMedia(id: string, form: FormData) {
  const user = await requireStaff("media");
  if (user.role_id === "editor") redirect("/admin?notice=denied");
  if (!uuid.safeParse(id).success || form.get("confirm") !== "yes") return;
  let notice = "deleted";
  try {
    await transaction(async client => {
      for (const table of ["coach","team","match","news","facility","equipment","gallery","training_schedule","tournament"]) {
        const result = await client.query("SELECT 1 FROM " + table + " WHERE strpos(body,$1)>0 LIMIT 1", ["/media/" + id]);
        if (result.rows.length) throw new Error("Linked media");
      }
      const result = await client.query("DELETE FROM media_asset WHERE id=$1 RETURNING id", [id]);
      if (result.rows.length) await client.query("INSERT INTO audit_log(actor_id,action,entity,record_id) VALUES($1,'delete','media',$2)", [user.id,id]);
    });
  } catch { notice = "linked"; }
  revalidatePath("/", "layout");
  redirect("/admin/media?notice=" + notice);
}

const staffInput = z.object({ login:z.string().refine(isLogin), email:email.or(z.literal("")), name:z.string().min(2).max(100), role_id:z.enum(["admin","editor","manager","content"]), password:z.string().max(128) });
export async function saveUser(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const actor = await requireStaff("users");
  if (id === actor.id) return {error:"Для изменения своей учётной записи используйте консоль сервера."};
  if (id && !uuid.safeParse(id).success) return {error:"Пользователь не найден."};
  const parsed = staffInput.safeParse({ login:normalizeLogin(form.get("login")), email:String(form.get("email") || "").trim().toLowerCase(), name:String(form.get("name") || "").trim(), role_id:form.get("role_id"), password:form.get("password") || "" });
  if (!parsed.success) return { error:"Проверьте данные пользователя." };
  const input = parsed.data;
  if (!id && !usernamePattern.test(input.login)) return { error:"Логин должен содержать 3–48 латинских букв, цифр, точек, дефисов или подчёркиваний." };
  const active = form.get("active") === "on";
  if ((!id || input.password) && input.password.length < 14) return { error:"Пароль должен содержать не менее 14 символов." };
  const hash = input.password ? await passwordHash(input.password) : null;
  try {
    await transaction(async client => {
      const result = id
        ? await client.query("UPDATE staff_user SET login=$2,email=$3,name=$4,password_hash=coalesce($5,password_hash),role_id=$6,active=$7 WHERE id=$1 RETURNING id", [id,input.login,input.email || null,input.name,hash,input.role_id,active])
        : await client.query("INSERT INTO staff_user(login,email,name,password_hash,role_id,active) VALUES($1,$2,$3,$4,$5,$6) RETURNING id", [input.login,input.email || null,input.name,hash,input.role_id,active]);
      if (!result.rows.length) throw new Error("Missing user");
      if (id) await client.query("DELETE FROM staff_session WHERE user_id=$1", [id]);
      await client.query("INSERT INTO audit_log(actor_id,action,entity,record_id) VALUES($1,$2,'users',$3)", [actor.id,id ? "update" : "create",result.rows[0].id]);
    });
  } catch (error) { return { error:formatProblem(error) }; }
  redirect("/admin/users?notice=saved");
}

export async function manageInquiry(id: string, form: FormData) {
  const actor = await requireStaff("inquiries");
  if (!uuid.safeParse(id).success) return;
  const action = form.get("intent");
  if (action !== "process" && action !== "delete") return;
  await transaction(async client => {
    const result = await client.query(action === "delete" ? "DELETE FROM inquiry WHERE id=$1 RETURNING id" : "UPDATE inquiry SET processed=true WHERE id=$1 RETURNING id", [id]);
    if (result.rows.length) await client.query("INSERT INTO audit_log(actor_id,action,entity,record_id) VALUES($1,$2,'inquiries',$3)", [actor.id,action,id]);
  });
  revalidatePath("/admin/inquiries");
}
