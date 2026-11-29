import { entries, mediaList, settings } from "@/lib/data";
import { saveSettings } from "@/lib/admin-actions";
import { siteFields, type SiteKey } from "@/lib/model";
import { brandColors, navigation, pageText } from "@/lib/site";
import { ActionForm, MediaPicker } from "./admin-form";

const palette = { brand_primary:brandColors.primary, brand_dark:brandColors.dark, brand_accent:brandColors.accent };
const pages = ["news","matches","teams","coaches","board","about","infrastructure","equipment","contacts","privacy"] as const;
const defaults = Object.fromEntries([
  ...navigation.map(([,key,label]) => [key,label]),
  ...pages.flatMap(page => {
    const copy = pageText({},page);
    return [["page_" + page + "_title",copy.title],["page_" + page + "_intro",copy.intro]];
  }),
]);
const groups: { title:string; fields:SiteKey[]; open?:boolean }[] = [
  { title:"Эмблема и оформление", open:true, fields:["club_name","city","region","logo","brand_primary","brand_dark","brand_accent"] },
  { title:"Главная страница", fields:["home_title","home_feature","home_feature_label","hero_image","hero_title","hero_caption","home_news_title","home_matches_title","home_board_title","home_board_caption"] },
  { title:"Названия в меню", fields:navigation.map(([,key]) => key) },
  { title:"Заголовки и описания страниц", fields:pages.flatMap(page => [("page_" + page + "_title") as SiteKey,("page_" + page + "_intro") as SiteKey]) },
  { title:"Содержание о клубе", fields:["about_intro","history","history_source","mission","method","ages","competition","competition_source","achievements","facility_image"] },
  { title:"Контакты и набор", fields:["phone","telegram","email","address","map","cta_label","contacts_join_title","join"] },
  { title:"Обращения и персональные данные", fields:["privacy","operator","form_enabled"] },
];
const longFields: SiteKey[] = ["about_intro","history","mission","method","ages","competition","achievements","join","privacy","operator","home_board_caption"];
const mediaFields: SiteKey[] = ["logo","hero_image","facility_image"];

export async function SiteSettingsForm() {
  const [site, assets, news] = await Promise.all([settings(),mediaList(),entries("news",true)]);
  return <ActionForm action={saveSettings}>
    <div className="settings-groups">{groups.map(group => <details className="settings-group" key={group.title} open={group.open}>
      <summary>{group.title}</summary>
      <div className="settings-group-grid">{group.fields.map(key => {
        const label = siteFields[key];
        const value = site[key] ?? defaults[key];
        if (mediaFields.includes(key)) return <MediaPicker key={key} name={key} title={label} initial={value} assets={assets} />;
        if (key in palette) return <label key={key}>{label}<input type="color" name={key} defaultValue={value || palette[key as keyof typeof palette]} /></label>;
        if (key === "home_feature") return <label key={key}>{label}<select name={key} defaultValue={value || ""}><option value="">Последняя опубликованная новость</option>{news.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>;
        if (key === "form_enabled") return <label key={key} className="check-label admin-check"><input name={key} type="checkbox" defaultChecked={value === "true"} />Включить форму обращений</label>;
        if (longFields.includes(key)) return <label key={key} className="field-wide">{label}<textarea name={key} defaultValue={value} rows={4} maxLength={30000} /></label>;
        return <label key={key}>{label}<input name={key} defaultValue={value} type={key === "email" ? "email" : ["telegram","map","history_source","competition_source"].includes(key) ? "url" : "text"} maxLength={key.startsWith("nav_") ? 30 : undefined} /></label>;
      })}</div>
    </details>)}</div>
  </ActionForm>;
}
