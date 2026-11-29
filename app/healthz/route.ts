import { query } from "@/lib/database.mjs";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await query("SELECT 1 FROM schema_migration LIMIT 1");
    return Response.json({ status:"ok" }, { headers:{ "Cache-Control":"no-store" } });
  } catch {
    return Response.json({ status:"unavailable" }, { status:503, headers:{ "Cache-Control":"no-store" } });
  }
}
