import type { Metadata } from "next";
import "./club.css";
import { settings } from "@/lib/data";
import { Footer, Header } from "@/components/club-shell";
import { clubPalette } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await settings();
  const club = [site.club_name,site.city].filter(Boolean).join(" · ");
  return { title:{default:club,template:"%s | " + club}, description:site.about_intro, openGraph:{type:"website",locale:"ru_RU",siteName:club}, ...(site.logo ? { icons:{icon:"/media/" + site.logo} } : {}) };
}

export default async function ClubLayout({ children }: { children: React.ReactNode }) {
  const site = await settings();
  return <div className="club-site" style={clubPalette(site)}><a className="skip" href="#main">К содержанию</a><Header site={site} /><main id="main">{children}</main><Footer site={site} /></div>;
}
