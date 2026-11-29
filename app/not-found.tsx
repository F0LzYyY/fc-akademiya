import Link from "next/link";
export default function NotFound() {
  return <section className="section problem"><div className="wrap"><p className="overline">404</p><h1>Страница не найдена</h1><Link className="button button-green" href="/">На главную</Link></div></section>;
}
