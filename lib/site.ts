import type { CSSProperties } from "react";
import type { Settings, SiteKey } from "./model";

export const crestSource = "/team-akademiya.png";
export const brandColors = { primary:"#006024", dark:"#16140f", accent:"#ffffff" };
export const hexColor = /^#[\da-f]{6}$/i;

export const navigation = [
  ["/","nav_home","Главная"],
  ["/news","nav_news","Новости"],
  ["/matches","nav_matches","Матчи"],
  ["/teams","nav_teams","Команды"],
  ["/coaches","nav_coaches","Тренерский штаб"],
  ["/board","nav_board","Стенд"],
  ["/about","nav_about","О клубе"],
  ["/infrastructure","nav_infrastructure","Инфраструктура"],
  ["/equipment","nav_equipment","Экипировка"],
  ["/contacts","nav_contacts","Контакты"],
] as const;

export function siteNavigation(site: Settings) {
  return navigation.map(([path,key,label]) => [path,site[key] || label] as const);
}

const pageCopy = {
  news: ["Новости клуба","Публикации ФК «Академия»."],
  matches: ["Матчи и результаты","Календарь и результаты игр академии."],
  teams: ["Команды","Возрастные группы и сезоны ФК «Академия»."],
  coaches: ["Тренерский штаб","Тренеры футбольного клуба «Академия»."],
  board: ["Информационный стенд","Расписание тренировок, объявления и сведения о матчах."],
  about: ["О клубе",""],
  infrastructure: ["Инфраструктура","Манеж, спортивные поля и тренировочное оборудование."],
  equipment: ["Экипировка и инвентарь","Форма, тренировочная одежда и оборудование клуба."],
  contacts: ["Контакты","Свяжитесь с клубом по вопросам тренировок, матчей и набора."],
  privacy: ["Обработка персональных данных",""],
} as const;

export function pageText(site: Settings, page: keyof typeof pageCopy) {
  const prefix = "page_" + page;
  return {
    title: site[(prefix + "_title") as SiteKey] || pageCopy[page][0],
    intro: site[(prefix + "_intro") as SiteKey] ?? pageCopy[page][1],
  };
}

export function clubPalette(site: Settings): CSSProperties {
  const color = (value: string | undefined, fallback: string) => value && hexColor.test(value) ? value : fallback;
  const primary = color(site.brand_primary,brandColors.primary);
  const dark = color(site.brand_dark,brandColors.dark);
  const accent = color(site.brand_accent,brandColors.accent);
  return {
    "--brand-primary":primary, "--brand-ink":dark, "--brand-accent":accent,
    "--on-primary":readableInk(primary), "--on-dark":readableInk(dark), "--on-accent":readableInk(accent),
  } as CSSProperties;
}

function readableInk(hex: string) {
  const channels = (hex.slice(1).match(/../g) || []).map(part => parseInt(part,16) / 255);
  const linear = channels.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2] > .179 ? "#000000" : "#ffffff";
}
