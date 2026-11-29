import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "./database.mjs";
import { rows } from "./data";
import { mayManage, type Staff } from "./model";

const cookieName = "akademiya_staff";
const lifetime = 60 * 60 * 8;
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export async function session() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return;
  return (await rows<Staff>(
    "SELECT u.id,u.login,u.email,u.name,u.role_id,u.active FROM staff_session s JOIN staff_user u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at > now() AND u.active",
    [digest(token)],
  ))[0];
}

export async function requireStaff(section?: string) {
  const user = await session();
  if (!user) redirect("/admin/login");
  if (section && !mayManage(user.role_id, section)) redirect("/admin?notice=denied");
  return user;
}

export async function startSession(id: string) {
  const token = randomBytes(32).toString("base64url");
  await query("DELETE FROM staff_session WHERE expires_at <= now()");
  await query("INSERT INTO staff_session(token_hash,user_id,expires_at) VALUES($1,$2,now()+make_interval(secs=>$3))", [digest(token), id, lifetime]);
  (await cookies()).set(cookieName, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: lifetime,
    secure: process.env.NODE_ENV === "production" && process.env.LOCAL_PREVIEW !== "1",
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await query("DELETE FROM staff_session WHERE token_hash=$1", [digest(token)]);
  jar.set(cookieName, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax" });
}

export async function requestBucket() {
  const incoming = await headers();
  const ip = process.env.TRUST_PROXY === "1" ? incoming.get("x-real-ip") : null;
  return digest(ip?.slice(0, 64) || "shared");
}

export async function limit(bucket: string, maximum: number, seconds: number) {
  await query("DELETE FROM rate_limit WHERE expires_at < now()");
  const result = await rows<{ hits: number }>(
    "INSERT INTO rate_limit (key,hits,expires_at) VALUES($1,1,now()+make_interval(secs=>$2)) ON CONFLICT (key) DO UPDATE SET hits=rate_limit.hits+1 RETURNING hits",
    [bucket, seconds],
  );
  return result[0].hits <= maximum;
}
