import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { disconnect, migrate, query } from "../lib/database.mjs";
import { passwordHash } from "../lib/password.mjs";

await mkdir(".data", { recursive:true });
const directory = await mkdtemp(path.resolve(".data","e2e-"));
process.env.DATABASE_URL = "";
process.env.DATA_DIR = directory;
process.env.LOCAL_PREVIEW = "1";
process.env.SITE_URL = "http://127.0.0.1:3197";

// Passwords are test fixtures for an isolated database.
const demo = [
  ["admin","Администратор проверки","QA-admin-example-2026"],
  ["editor","Редактор проверки","QA-editor-example-2026"],
];
try {
  await migrate();
  await query("UPDATE site_settings SET value='true' WHERE key='form_enabled'");
  await query("UPDATE site_settings SET value='Тестовый оператор' WHERE key='operator'");
  await query("UPDATE site_settings SET value='Тестовый текст политики для проверки формы обращения.' WHERE key='privacy'");
  for (const [role,name,password] of demo) await query(
    "INSERT INTO staff_user(id,login,name,password_hash,role_id) VALUES($1,$2,$3,$4,$5)",
    [randomUUID(), "qa-" + role,name,await passwordHash(password),role],
  );
} finally {
  await disconnect();
}

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3197"], { stdio:"inherit", env:process.env });
for (const signal of ["SIGINT","SIGTERM"]) process.on(signal, () => server.kill(signal));
server.once("exit", async (code) => {
  await rm(directory, { recursive:true,force:true }).catch(() => {});
  process.exit(code || 0);
});
