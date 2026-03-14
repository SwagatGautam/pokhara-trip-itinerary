import { neon } from "@neondatabase/serverless";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const sql = neon(process.env.DATABASE_URL);

  // Auto-create table if not exists
  await sql`
    CREATE TABLE IF NOT EXISTS expenses (
      id        SERIAL PRIMARY KEY,
      day       INTEGER NOT NULL,
      category  TEXT NOT NULL,
      label     TEXT NOT NULL,
      amount    NUMERIC(10,2) NOT NULL,
      paid_by   TEXT NOT NULL,
      note      TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  if (req.method === "GET") {
    const rows = await sql`SELECT * FROM expenses ORDER BY day, created_at`;
    return res.status(200).json(rows);
  }

  if (req.method === "POST") {
    const { day, category, label, amount, paid_by, note } = req.body;
    if (!day || !category || !label || !amount || !paid_by) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const [row] = await sql`
      INSERT INTO expenses (day, category, label, amount, paid_by, note)
      VALUES (${day}, ${category}, ${label}, ${amount}, ${paid_by}, ${note || null})
      RETURNING *
    `;
    return res.status(201).json(row);
  }

  if (req.method === "DELETE") {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: "Missing id" });
    await sql`DELETE FROM expenses WHERE id = ${id}`;
    return res.status(200).json({ deleted: true });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
