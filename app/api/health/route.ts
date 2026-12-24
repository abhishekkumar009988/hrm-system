import { connection } from "next/server";

import { checkDbConnection } from "@/lib/db";

export async function GET() {
  await connection();
  const health = await checkDbConnection();

  return Response.json(health, {
    status: health.connected ? 200 : 503,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
