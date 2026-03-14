# 🏔 Pokhara Trip 2026 — Trip App

Live itinerary, checklist & expense tracker for the Kathmandu → Pokhara → Ghandruk trip.

---

## 📁 Project Structure

```
pokhara-trip/
├── index.html          ← Main frontend (all-in-one)
├── api/
│   ├── expenses.js     ← GET / POST / DELETE expenses (NeonDB)
│   └── checklist.js    ← GET / PATCH checklist states (NeonDB)
├── package.json        ← @neondatabase/serverless dependency
├── vercel.json         ← URL rewrites
└── README.md
```

---

## 🚀 Deploy to Vercel

### 1. Set up NeonDB
1. Go to [neon.tech](https://neon.tech) → create a free project
2. Copy your **Connection String** — looks like:
   `postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require`

### 2. Deploy
```bash
# Install Vercel CLI if you don't have it
npm i -g vercel

# From inside the pokhara-trip folder
cd pokhara-trip
vercel

# Follow the prompts — link to your Vercel account/project
```

### 3. Add Environment Variable
In Vercel Dashboard → your project → **Settings → Environment Variables**:

| Name | Value |
|------|-------|
| `DATABASE_URL` | `postgresql://your-neon-connection-string` |

Or via CLI:
```bash
vercel env add DATABASE_URL
# Paste your NeonDB connection string when prompted
```

### 4. Redeploy
```bash
vercel --prod
```

Tables are **auto-created** on first API call — no migrations needed.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Itinerary** | 5-day timeline with place photo strips, event cards |
| **Checklist** | Per-day tasks with live progress bar, synced to NeonDB |
| **Expenses** | Add/delete expenses by category, day, payer |
| **Split** | Auto-calculates who owes who at the end |
| **Offline-safe** | Checklist renders from local state even if DB is slow |

---

## 🗄 Database Schema

**expenses**
```sql
id         SERIAL PRIMARY KEY
day        INTEGER
category   TEXT   -- transport, hotel, food, activity, entry, shopping, misc
label      TEXT
amount     NUMERIC(10,2)
paid_by    TEXT   -- 'Person 1', 'Person 2', 'split'
note       TEXT
created_at TIMESTAMPTZ
```

**checklist**
```sql
id      TEXT PRIMARY KEY   -- e.g. 'c1-1', 'c3-4'
done    BOOLEAN
done_at TIMESTAMPTZ
```
