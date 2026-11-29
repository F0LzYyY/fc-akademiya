import type { Metadata } from "next";
import { Board, type BoardItem } from "@/components/interaction";
import { PageHeading, str } from "@/components/public-ui";
import { entries, settings } from "@/lib/data";
import { clubCalendar } from "@/lib/club-calendar";
import { boardCategories, displayDate } from "@/lib/model";
import { pageText } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { title, intro } = pageText(await settings(),"board");
  return { title, description:intro, alternates:{canonical:"/board"} };
}

export default async function BoardPage() {
  const [site, announcements, schedule, calendar] = await Promise.all([
    settings(), entries("announcements"), entries("schedule"), clubCalendar(),
  ]);
  const teamNames = Object.fromEntries(calendar.teams.map(team => [team.id,team.title]));
  const sessionItems = schedule.filter(item => +new Date(item.ends_at || item.starts_at!) >= calendar.now)
    .sort((a,b) => +new Date(a.starts_at!) - +new Date(b.starts_at!));
  const games = [...calendar.upcoming,...calendar.results];
  const items: BoardItem[] = [
    ...announcements.map(item => ({ id:item.id, category:item.category || "notices", label:boardCategories[item.category as keyof typeof boardCategories] || "Объявление", title:item.title, date:displayDate(item.published_at), line:str(item.body), team:item.team_id, pinned:item.pinned, urgent:item.urgent })),
    ...games.map(item => ({
      id:item.id, category:"matches", label:item.category === "completed" ? "Результат" : "Предстоящий матч",
      title:teamNames[item.team_id!] + " — " + item.title, date:displayDate(item.starts_at!,item.category !== "completed"),
      ...(item.category === "completed" ? {score:item.score_for + " : " + item.score_against} : {}),
      line:str(item.venue) || calendar.facilities.find(place => place.id === item.facility_id)?.title,
      team:item.team_id, href:"/matches/" + item.slug,
    })),
    ...sessionItems.map(item => ({ id:item.id, category:"schedule", label:teamNames[item.team_id!] || "Тренировка", title:item.title, date:displayDate(item.starts_at!,true), line:str(item.venue) || calendar.facilities.find(place => place.id === item.facility_id)?.title, team:item.team_id })),
    ...(site.phone ? [{ id:"club-phone",category:"contacts",label:"Контакты",title:"Связаться с клубом",line:site.phone,href:"/contacts" }] : []),
  ];
  const filters = [{id:"all",title:"Все"},{id:"matches",title:"Матчи"},{id:"schedule",title:"Тренировки"},{id:"notices",title:"Объявления"},{id:"contacts",title:"Контакты"},...Object.entries(boardCategories).filter(([id]) => !["notices","contacts"].includes(id)).map(([id,title]) => ({id,title}))];
  const copy = pageText(site,"board");
  return <><PageHeading {...copy} /><section className="section board-page"><div className="wrap"><Board items={items} teams={calendar.teams} filters={filters} /></div></section></>;
}
