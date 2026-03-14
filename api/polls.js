import { neon } from "@neondatabase/serverless";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const sql = neon(process.env.DATABASE_URL);

  // Auto-create table
  await sql`
    CREATE TABLE IF NOT EXISTS polls (
      id SERIAL PRIMARY KEY,
      question TEXT NOT NULL,
      options JSONB NOT NULL,
      created_by TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS poll_votes (
      poll_id INTEGER NOT NULL,
      voter TEXT NOT NULL,
      option_idx INTEGER NOT NULL,
      PRIMARY KEY (poll_id, voter)
    )
  `;

  if (req.method === "GET") {
    const polls = await sql`SELECT * FROM polls ORDER BY created_at DESC`;
    const votes = await sql`SELECT * FROM poll_votes`;

    // Merge votes into polls
    const enhancedPolls = polls.map(p => {
      const pVotes = votes.filter(v => v.poll_id === p.id);
      return { ...p, votes: pVotes };
    });

    return res.status(200).json(enhancedPolls);
  }

  if (req.method === "POST") {
    // Create new poll
    const { question, options, created_by } = req.body;
    if (!question || !options || !Array.isArray(options)) {
      return res.status(400).json({ error: "Missing fields" });
    }
    const [row] = await sql`
      INSERT INTO polls (question, options, created_by)
      VALUES (${question}, ${JSON.stringify(options)}, ${created_by || 'Unknown'})
      RETURNING *
    `;
    return res.status(201).json({ ...row, votes: [] });
  }

  if (req.method === "PUT") {
    // Vote on a poll
    const { poll_id, voter, option_idx } = req.body;
    if (!poll_id || !voter || option_idx === undefined) {
      return res.status(400).json({ error: "Missing fields" });
    }

    // Upsert vote
    await sql`
      INSERT INTO poll_votes (poll_id, voter, option_idx)
      VALUES (${poll_id}, ${voter}, ${option_idx})
      ON CONFLICT (poll_id, voter) 
      DO UPDATE SET option_idx = EXCLUDED.option_idx
    `;
    return res.status(200).json({ success: true });
  }

  if (req.method === "DELETE") {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: "Missing id" });
    await sql`DELETE FROM poll_votes WHERE poll_id = ${id}`;
    await sql`DELETE FROM polls WHERE id = ${id}`;
    return res.status(200).json({ deleted: true });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
