import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";

const state = globalThis;
const migrationDirectory = path.join(process.cwd(), "db");

async function connect() {
  const url = process.env.DATABASE_URL;
  if (url || process.env.PGHOST) {
    return new pg.Pool({ connectionString: url || undefined, connectionTimeoutMillis: 5000 });
  }
  if (process.env.NODE_ENV === "production" && process.env.LOCAL_PREVIEW !== "1") {
    throw new Error("PostgreSQL connection settings are required in production");
  }
  const directory = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || ".data/postgres");
  await mkdir(directory, { recursive: true });
  return PGlite.create(directory);
}

export function database() {
  if (!state.academyDatabase) {
    state.academyDatabase = connect().catch((error) => {
      delete state.academyDatabase;
      throw error;
    });
  }
  return state.academyDatabase;
}

export async function query(sql, values = []) {
  return (await database()).query(sql, values);
}

/** @template T @param {(client: {query: (sql: string, values?: unknown[]) => Promise<{rows: Record<string,string>[]}>}) => Promise<T>} callback */
export async function transaction(callback) {
  const db = await database();
  if (db instanceof PGlite) return db.transaction(callback);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function migrate() {
  const names = (await readdir(migrationDirectory)).filter((name) => /^\d+_.+\.sql$/.test(name)).sort();
  return transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(67356428)");
    await client.query("CREATE TABLE IF NOT EXISTS schema_migration (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
    const { rows } = await client.query("SELECT name FROM schema_migration");
    const applied = new Set(rows.map(({ name }) => name));
    for (const name of names) {
      if (applied.has(name)) continue;
      const sql = await readFile(path.join(migrationDirectory, name), "utf8");
      if ("exec" in client) await client.exec(sql);
      else await client.query(sql);
      await client.query("INSERT INTO schema_migration(name) VALUES ($1)", [name]);
    }
  });
}

export async function disconnect() {
  if (!state.academyDatabase) return;
  const db = await state.academyDatabase;
  if (db instanceof PGlite) await db.close();
  else await db.end();
  delete state.academyDatabase;
}
