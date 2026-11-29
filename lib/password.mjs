import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const options = { N: 2 ** 16, r: 8, p: 1, maxmem: 96 * 1024 * 1024 };

export async function passwordHash(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt, 64, options);
  return salt + ":" + hash.toString("hex");
}

export async function validPassword(password, stored) {
  const [salt, expected] = (stored || "0".repeat(32) + ":" + "0".repeat(128)).split(":");
  const actual = await derive(password, salt, 64, options);
  return timingSafeEqual(actual, Buffer.from(expected, "hex")) && Boolean(stored);
}
