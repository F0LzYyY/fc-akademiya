import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/lib/admin-actions";
import { session } from "@/lib/auth";
import { ActionForm } from "@/components/admin-form";
export default async function Login() {
  if (await session()) redirect("/admin");
  return <div className="login-backdrop"><div className="login-card">
    <Link className="source" href="/">ФК «Академия» · Энгельс</Link>
    <h1>Вход в панель управления</h1>
    <ActionForm action={login} layout={false} label="Войти">
      <label>Логин<input name="login" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={180} /></label>
      <label>Пароль<input name="password" type="password" autoComplete="current-password" required maxLength={128} /></label>
    </ActionForm>
  </div></div>;
}
