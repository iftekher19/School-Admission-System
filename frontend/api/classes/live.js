import { createRealtime, rawSql } from "@neon/realtime/server";

const databaseUrl = process.env.DATABASE_URL;
const realtimeSecret = process.env.NEON_REALTIME_SECRET;

const classesQuery = rawSql(`
  SELECT
    c."Id" AS "id",
    c."Name" AS "name",
    c."TotalSeats" AS "totalSeats",
    COUNT(h."Id") FILTER (WHERE h."Status" = 'HELD')::int AS "heldSeats",
    COUNT(h."Id") FILTER (WHERE h."Status" = 'CONFIRMED')::int AS "confirmedSeats",
    c."TotalSeats" - COUNT(h."Id") FILTER (
      WHERE h."Status" IN ('HELD', 'CONFIRMED')
    )::int AS "availableSeats"
  FROM "Classes" AS c
  LEFT JOIN "AdmissionHolds" AS h ON h."ClassId" = c."Id"
  GROUP BY c."Id"
  ORDER BY c."Name", c."Id"
`);

export default async function handler(request) {
  if (request.method !== "GET") {
    return new Response("Method not allowed", { status: 405 });
  }

  if (!databaseUrl || !realtimeSecret) {
    return Response.json(
      { message: "Neon Realtime server environment is not configured." },
      { status: 503 },
    );
  }

  try {
    const database = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
    const realtime = createRealtime({ secret: realtimeSecret, db: database });
    const sealedQuery = await realtime.seal({ query: classesQuery });
    return Response.json(sealedQuery, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { message: "Unable to prepare live class availability." },
      { status: 503 },
    );
  }
}
