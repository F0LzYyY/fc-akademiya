"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section className="section problem"><div className="wrap"><p className="overline">500</p><h1>Страница временно недоступна</h1><div className="link-row"><button type="button" className="button button-green" onClick={reset}>Повторить</button><Link href="/" className="button button-outline">На главную</Link></div></div></section>;
}
