import type { Metadata } from "next";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title:"Панель управления",robots:{index:false,follow:false} };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <main className="admin-root" id="main">{children}</main>;
}
