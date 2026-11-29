import nextEnv from "@next/env";
import { Writable } from "node:stream";
import { createInterface } from "node:readline/promises";
import { migrate, disconnect, transaction } from "../lib/database.mjs";
import { passwordHash } from "../lib/password.mjs";
import { isLogin, normalizeLogin, usernamePattern } from "../lib/credentials.mjs";

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
const command = process.argv[2];

try {
  if (command === "migrate") {
    await migrate();
    console.log("Миграции применены.");
  } else if (command === "admin" || command === "reset") {
    const [identifier, name] = process.argv.slice(3);
    const login = normalizeLogin(identifier);
    if (command === "admin" && (!usernamePattern.test(login) || !name?.trim() || name.trim().length > 100)) {
      throw new Error("Укажите имя и логин из 3–48 символов: латинские буквы, цифры, точка, дефис или подчёркивание.");
    }
    if (command === "reset" && !isLogin(login)) throw new Error("Укажите логин пользователя.");
    if (!process.stdin.isTTY) throw new Error("Запустите команду в интерактивном терминале.");
    const silent = new Writable({ write(_chunk, _encoding, callback) { callback(); } });
    const consoleReader = createInterface({ input: process.stdin, output: silent, terminal: true, historySize: 0 });
    let password;
    try {
      process.stdout.write("Пароль (от 14 символов, ввод скрыт): ");
      password = await consoleReader.question("");
      process.stdout.write("\nПовторите пароль: ");
      const repeated = await consoleReader.question("");
      process.stdout.write("\n");
      if (password !== repeated || password.length < 14 || password.length > 128) throw new Error("Проверьте длину и совпадение паролей.");
    } finally {
      consoleReader.close();
    }
    const hash = await passwordHash(password);
    await transaction(async (client) => {
      const result = await (command === "admin"
        ? client.query("INSERT INTO staff_user(login,name,password_hash,role_id) VALUES($1,$2,$3,'admin') RETURNING id", [login, name.trim(), hash])
        : client.query("UPDATE staff_user SET password_hash=$2 WHERE login=$1 RETURNING id", [login, hash]));
      const user = result.rows[0];
      if (!user) throw new Error("Пользователь не найден.");
      if (command === "reset") await client.query("DELETE FROM staff_session WHERE user_id=$1", [user.id]);
      await client.query("INSERT INTO audit_log(action,entity,record_id) VALUES($1,'users',$2)", [command === "admin" ? "create" : "reset", user.id]);
    });
    console.log("Аккаунт сохранён.");
  } else {
    throw new Error("Доступные команды: migrate, admin, reset.");
  }
} catch (error) {
  console.error(error.code === "23505" ? "Этот логин уже занят." : error.message);
  process.exitCode = 1;
} finally {
  await disconnect();
}
