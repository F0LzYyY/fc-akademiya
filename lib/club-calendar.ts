import { entries, timestamp } from "./data";

export async function clubCalendar() {
  const [matches, teams, tournaments, facilities, now] = await Promise.all([
    entries("matches"), entries("teams"), entries("tournaments"), entries("facilities"), timestamp(),
  ]);
  const upcoming = matches.filter(match => match.category === "upcoming" && +new Date(match.starts_at!) >= now)
    .sort((a,b) => +new Date(a.starts_at!) - +new Date(b.starts_at!));
  const results = matches.filter(match => match.category === "completed")
    .sort((a,b) => +new Date(b.starts_at!) - +new Date(a.starts_at!));
  return { matches, teams, tournaments, facilities, now, upcoming, results };
}
