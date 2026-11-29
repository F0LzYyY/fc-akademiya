import { boardCategories, equipment, facilities, matchStatuses, type Section } from "./model";
export type Field = { key: string; title: string; kind?: "long" | "markdown" | "date" | "number" | "check" | "url" | "select" | "media" | "relation" | "multi"; required?: boolean; min?: number; max?: number; choices?: Record<string,string>; relation?: Section | "categories" | "media" };
const field = (key: string, title: string, config: Omit<Field,"key" | "title"> = {}): Field => ({ key,title,...config });
const text = (key: string, title: string, required = false) => field(key,title,{ required });
const long = (key: string, title: string) => field(key,title,{ kind: "long" });
const markdown = (title: string) => field("body",title,{ kind: "markdown" });
const date = (key: string, title: string, required = false) => field(key,title,{ kind: "date",required });
const check = (key: string, title: string) => field(key,title,{ kind: "check" });
const select = (key: string, title: string, choices: Record<string,string>) => field(key,title,{ kind: "select",choices,required:true });
const relation = (key: string, title: string, relation: Field["relation"], required = false) => field(key,title,{ kind: "relation",relation,required });
const multi = (key: string, title: string, relation: Field["relation"]) => field(key,title,{ kind: "multi",relation });
const image = field("media_id","Обложка или фотография",{ kind:"media" });
const source = field("source_url","Ссылка на источник",{ kind:"url" });
const summary = long("summary","Краткое описание");
const venue = [relation("facility_id","Спортивный объект","facilities"),text("venue","Другой адрес или площадка")];
const team = (required = false) => relation("team_id","Команда","teams",required);
const tournament = relation("tournament_id","Турнир","tournaments");

export const adminFields: Record<Section, Field[]> = {
  news: [relation("category","Категория","categories",true),summary,markdown("Текст новости"),text("author","Автор"),image,team(),tournament,text("seo_title","SEO-заголовок"),long("seo_description","Метаописание"),source],
  announcements: [select("category","Категория",boardCategories),long("body","Текст объявления"),team(),date("starts_at","Начало показа"),date("ends_at","Окончание показа"),check("urgent","Срочное объявление"),check("pinned","Закрепить"),field("priority","Приоритет (0–100)",{ kind:"number",min:0,max:100 })],
  teams: [text("age_group","Возрастная категория",true),text("season","Сезон",true),summary,markdown("Описание"),long("awards","Достижения"),multi("coaches","Тренеры","coaches"),image,source],
  coaches: [text("position","Должность"),text("specialization","Специализация"),long("education","Образование и квалификация"),long("licenses","Лицензии"),long("experience","Профессиональный опыт"),long("awards","Достижения"),markdown("Биография"),multi("teams","Связанные команды","teams"),image,source],
  matches: [team(true),tournament,...venue,date("starts_at","Дата и время игры",true),select("category","Статус матча",matchStatuses),field("score_for","Голы академии",{ kind:"number",min:0,max:999 }),field("score_against","Голы соперника",{ kind:"number",min:0,max:999 }),markdown("Отчёт о матче"),image,source],
  schedule: [team(true),...venue,date("starts_at","Начало",true),date("ends_at","Окончание"),markdown("Примечание")],
  tournaments: [text("season","Сезон",true),markdown("Описание"),source],
  facilities: [select("category","Категория",facilities),text("address","Адрес"),field("map_url","Ссылка на карту",{kind:"url"}),text("phone","Телефон"),summary,markdown("Описание"),image,
    text("field_type","Тип поля"),text("dimensions","Размеры"),text("surface","Покрытие"),text("lighting","Освещение"),text("winter","Занятия зимой"),
    text("changing","Раздевалки"),text("showers","Душевые и санитарные помещения"),text("extra_rooms","Дополнительные помещения"),text("accessibility","Доступность"),
    text("stands","Трибуны"),text("usage","Использование"),select("ownership","Статус использования",{"":"Не указан","Собственный":"Собственный","Аренда":"Аренда","Договор":"Договор"}),source]
    .map(f => f.key === "ownership" ? { ...f, required:false } : f),
  equipment: [select("category","Категория",equipment),summary,markdown("Назначение и использование"),image,source],
  galleries: [text("category","Категория (club — о клубе, infrastructure — инфраструктура)",true),markdown("Описание"),relation("facility_id","Объект","facilities"),team(),relation("news_id","Новость","news"),relation("match_id","Матч","matches"),multi("assets","Фотографии","media")],
};

export const baseFields = (section: Section): Field[] => [
  text("title", section === "matches" ? "Соперник" : "Название", true),text("slug","Адрес страницы (slug)"),
  select("status","Статус публикации",{ draft:"Черновик",published:"Опубликовано",archived:"Архив" }),
  date("published_at","Дата публикации (время Энгельса)",true),
];
