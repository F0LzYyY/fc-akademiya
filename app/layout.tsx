import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/oswald";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: "ФК «Академия» — Энгельс",
  description: "Футбольный клуб «Академия» в Энгельсе. Матчи, новости, команды, тренеры, футбольный манеж и запись на просмотр.",
  openGraph: { type: "website", locale: "ru_RU", siteName: "ФК «Академия» Энгельс" },
  icons: { icon: "/team-akademiya.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ru"><body>{children}</body></html>;
}
