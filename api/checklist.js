import { neon } from "@neondatabase/serverless";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, PATCH, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const sql = neon(process.env.DATABASE_URL);

  await sql`
    CREATE TABLE IF NOT EXISTS checklist (
      id      TEXT PRIMARY KEY,
      done    BOOLEAN DEFAULT FALSE,
      done_at TIMESTAMPTZ
    )
  `;

  if (req.method === "GET") {
    const rows = await sql`SELECT * FROM checklist`;
    // Return as { id: done } map
    const map = {};
    for (const r of rows) map[r.id] = { done: r.done, done_at: r.done_at };
    return res.status(200).json(map);
  }

  if (req.method === "PATCH") {
    const { id, done } = req.body;
    if (!id || done === undefined) return res.status(400).json({ error: "Missing id or done" });
    const [row] = await sql`
      INSERT INTO checklist (id, done, done_at)
      VALUES (${id}, ${done}, ${done ? new Date().toISOString() : null})
      ON CONFLICT (id) DO UPDATE
        SET done = EXCLUDED.done, done_at = EXCLUDED.done_at
      RETURNING *
    `;
    return res.status(200).json(row);
  }

  return res.status(405).json({ error: "Method not allowed" });
}
