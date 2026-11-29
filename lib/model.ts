export const sections = {
  news: { table: "news", title: "Новости", role: "editor" },
  announcements: { table: "announcement", title: "Информационный стенд", role: "editor" },
  teams: { table: "team", title: "Команды", role: "manager" },
  coaches: { table: "coach", title: "Тренеры", role: "manager" },
  matches: { table: "match", title: "Матчи", role: "manager" },
  schedule: { table: "training_schedule", title: "Тренировки", role: "manager" },
  tournaments: { table: "tournament", title: "Турниры", role: "manager" },
  facilities: { table: "facility", title: "Инфраструктура", role: "content" },
  equipment: { table: "equipment", title: "Экипировка и инвентарь", role: "content" },
  galleries: { table: "gallery", title: "Фотогалереи", role: "content" },
} as const;

export type Section = keyof typeof sections;
export type Role = "admin" | "editor" | "manager" | "content";
export type Staff = { id: string; login: string; email: string | null; name: string; role_id: Role; active: boolean };
export type Option = { id: string; title: string };
export type Media = { id: string; name: string; alt: string; width: number; height: number };
export type Entry = {
  id: string;
  slug: string;
  title: string;
  status: "draft" | "published" | "archived";
  published_at: Date;
  updated_at: Date;
  media_id?: string | null;
  media_alt?: string | null;
  category?: string;
  age_group?: string;
  season?: string;
  starts_at?: Date;
  ends_at?: Date;
  team_id?: string;
  tournament_id?: string;
  facility_id?: string;
  news_id?: string;
  match_id?: string;
  score_for?: number;
  score_against?: number;
  urgent?: boolean;
  pinned?: boolean;
  priority?: number;
} & Record<string, string | number | boolean | Date | null | undefined>;

export const boardCategories = {
  notices: "Объявления", camps: "Сборы", tournaments: "Турниры",
  changes: "Изменения", organization: "Организационное", contacts: "Контакты",
};
export const facilities = { arena: "Футбольный манеж", outdoor: "Стадионы и поля", additional: "Дополнительные помещения" };
export const equipment = { inventory: "Инвентарь", home: "Домашняя форма", away: "Гостевая форма", training: "Тренировочная одежда", bibs: "Манишки", suits: "Спортивные костюмы", extras: "Дополнительные элементы" };
export const matchStatuses = { upcoming: "Предстоящий", completed: "Завершён", cancelled: "Отменён" };
export const publication = { draft: "Черновик", published: "Опубликовано", archived: "Архив" };
export const roleNames: Record<Role, string> = { admin: "Суперадминистратор", editor: "Редактор", manager: "Менеджер команд", content: "Контент-менеджер" };

export function isSection(value: string): value is Section {
  return Object.hasOwn(sections, value);
}

export function mayManage(role: Role, section: string) {
  if (role === "admin") return true;
  if (section === "media") return role === "content" || role === "editor";
  if (section === "settings") return role === "content";
  return isSection(section) && sections[section].role === role;
}

export function publicPath(section: Section, slug: string) {
  if (section === "facilities" || section === "galleries") return "/infrastructure#" + slug;
  if (section === "schedule" || section === "announcements") return "/board";
  if (section === "tournaments") return "/matches";
  return "/" + section + "/" + slug;
}

export const siteFields = {
  club_name: "Название клуба", city: "Город", region: "Регион",
  hero_title: "Заголовок первого экрана", hero_caption: "Слоган",
  hero_image: "Фото первого экрана", facility_image: "Фото инфраструктуры", logo: "Оригинальная эмблема",
  phone: "Телефон", telegram: "Telegram", email: "Электронная почта", address: "Адрес", map: "Ссылка на карту",
  about_intro: "Введение о клубе", history: "История", mission: "Миссия", method: "Подход к подготовке",
  ages: "Возрастные направления", competition: "Участие в соревнованиях", achievements: "Достижения",
  join: "Порядок записи", privacy: "Политика обработки данных", operator: "Сведения об операторе",
  brand_primary: "Основной цвет", brand_dark: "Тёмный цвет", brand_accent: "Контрастный цвет",
  home_title: "Название на главной", home_feature: "Главная новость", home_feature_label: "Подпись главной новости",
  home_news_title: "Заголовок ленты", home_matches_title: "Заголовок матч-центра",
  home_board_title: "Заголовок стенда на главной", home_board_caption: "Краткое описание стенда",
  nav_home: "Главная", nav_news: "Новости", nav_matches: "Матчи", nav_teams: "Команды",
  nav_coaches: "Тренерский штаб", nav_board: "Стенд", nav_about: "О клубе",
  nav_infrastructure: "Инфраструктура", nav_equipment: "Экипировка", nav_contacts: "Контакты",
  page_news_title: "Новости · заголовок", page_news_intro: "Новости · описание",
  page_matches_title: "Матчи · заголовок", page_matches_intro: "Матчи · описание",
  page_teams_title: "Команды · заголовок", page_teams_intro: "Команды · описание",
  page_coaches_title: "Тренерский штаб · заголовок", page_coaches_intro: "Тренерский штаб · описание",
  page_board_title: "Стенд · заголовок", page_board_intro: "Стенд · описание",
  page_about_title: "О клубе · заголовок", page_about_intro: "О клубе · подзаголовок",
  page_infrastructure_title: "Инфраструктура · заголовок", page_infrastructure_intro: "Инфраструктура · описание",
  page_equipment_title: "Экипировка · заголовок", page_equipment_intro: "Экипировка · описание",
  page_contacts_title: "Контакты · заголовок", page_contacts_intro: "Контакты · описание",
  page_privacy_title: "Политика · заголовок", page_privacy_intro: "Политика · описание",
  cta_label: "Кнопка записи в шапке", contacts_join_title: "Заголовок блока записи",
  history_source: "История · источник", competition_source: "Соревнования · источник",
  form_enabled: "Форма обращений",
} as const;
export type SiteKey = keyof typeof siteFields;
export type Settings = Partial<Record<SiteKey, string>>;

export const timeZone = "Europe/Saratov";
export function displayDate(date: Date | string, withTime = false) {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone, day: "numeric", month: "long", year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(date));
}
