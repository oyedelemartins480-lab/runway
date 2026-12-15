# Runway — Opportunity Tracker

Never miss another deadline. Runway tracks scholarships, hackathons, fellowships, internships, grants, funded conferences and ambassador programmes, then counts down to every deadline like an airport departures board.

## Features

- **Radar** — live countdown board for deadlines in the next 45 days (coral ≤ 3 days, amber ≤ 14), win-rate stats, and an "Expected cycles" watchlist for recurring programmes.
- **Explore** — search, category filters, sorting, and one-tap tracking.
- **Pipeline** — Saved → Preparing → Applied → Interview → Won / Not this time, with per-opportunity checklists and notes.
- **Paste to add (AI)** — paste a flyer, tweet or email; Claude fills in the form.
- **Fit check (AI)** — scores you 0–100 against an opportunity, lists gaps, and generates an application checklist.
- **Calendar export** — `.ics` file with 7-day and 1-day reminders. CSV export too.
- **Copy for WhatsApp** — share any opportunity with your team in one tap.
- **Sources** — curated list of the best places to find opportunities, plus a weekly 20-minute sweep routine.

## Project structure

```
index.html               the whole app (HTML + CSS + JS, no build step)
data/opportunities.json  starter opportunities loaded on first visit
api/ai.js                Vercel serverless function for the AI features
api/config.js            public settings for accounts and sync
supabase/setup.sql       database table and access rules for sync
vendor/supabase.js       Supabase client, loaded only when sync is on
```

## Run locally

Open `index.html` through any static server (opening the file directly blocks the data fetch):

```bash
npx serve .
```

AI features need the serverless function, so use the Vercel CLI instead:

```bash
npm i -g vercel
cp .env.example .env.local   # add your ANTHROPIC_API_KEY
vercel dev
```

## Deploy to Vercel

1. Push this folder to a GitHub repo.
2. In Vercel: **Add New → Project → Import** the repo. Framework preset: **Other**. No build command.
3. **Settings → Environment Variables:** add `ANTHROPIC_API_KEY` (from console.anthropic.com). Also add `APP_PASSCODE` (any long phrase). AI stays off without it, so strangers can't spend your credit. Enter the same passcode in the app under *Edit my profile*.
4. Redeploy. The AI buttons appear once both are set; without them the app still works fully, minus AI.

## How data is stored

Opportunities, your pipeline, notes and profile are saved in your browser (`localStorage`), so each browser keeps its own copy. Use **Download CSV** to back up. Turn on accounts (below) to sync across devices.

## Accounts and sync (optional)

People sign in with an emailed link, and their opportunities, pipeline, checklists and notes follow them to every device. The newest change to each item wins. Until this is set up, the sign-in button stays hidden.

1. Create a project at supabase.com.
2. **SQL Editor → New query:** paste `supabase/setup.sql` and run it.
3. **Authentication → URL Configuration:** set the Site URL to your Runway address and add the same address, with a trailing `/`, to the redirect URLs.
4. In Vercel, add `SUPABASE_URL` and `SUPABASE_ANON_KEY` (the anon or publishable key, never the secret one), then redeploy.
5. Before inviting other people, add your own SMTP sender under **Authentication → Emails**. Supabase's built-in sender is only meant for testing.

## Updating the starter feed

Edit `data/opportunities.json`. Each entry:

```json
{
  "id": "unique-slug",
  "title": "Programme name 2027",
  "org": "Organisation",
  "cat": "scholarship | fellowship | hackathon | internship | grant | accelerator | conference | travel | ambassador | research | competition",
  "deadline": "YYYY-MM-DD or empty",
  "estimated": false,
  "rolling": false,
  "value": "$5,000 grant",
  "where": "Remote",
  "url": "https://…",
  "eligibility": "Who can apply",
  "dateNote": "Extra context about the date",
  "addedAt": 1764892800000
}
```

New entries reach every browser on its next visit. Saved, edited and deleted entries, pipeline and notes are never overwritten, so editing an existing entry only reaches new visitors. Never reuse an `id`.
