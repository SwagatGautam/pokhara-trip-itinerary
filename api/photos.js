import { neon } from "@neondatabase/serverless";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const sql = neon(process.env.DATABASE_URL);

  // Auto-create photos table
  await sql`
    CREATE TABLE IF NOT EXISTS photos (
      id SERIAL PRIMARY KEY,
      uploader TEXT NOT NULL,
      image_data TEXT NOT NULL,
      caption TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  if (req.method === "GET") {
    // Return photos sorted by newest first
    const photos = await sql`SELECT id, uploader, image_data, caption, created_at FROM photos ORDER BY created_at DESC LIMIT 50`;
    return res.status(200).json(photos);
  }

  if (req.method === "POST") {
    const { uploader, image_data, caption } = req.body;
    if (!uploader || !image_data) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const [row] = await sql`
      INSERT INTO photos (uploader, image_data, caption)
      VALUES (${uploader}, ${image_data}, ${caption || null})
      RETURNING id, uploader, caption, created_at
    `;
    return res.status(201).json(row);
  }

  if (req.method === "DELETE") {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: "Missing config" });
    await sql`DELETE FROM photos WHERE id = ${id}`;
    return res.status(200).json({ deleted: true });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
