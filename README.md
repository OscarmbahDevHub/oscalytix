# Oscalytix: Sports Intelligence

**See Beyond the Score.**

Live demo: https://oscalytix.vercel.app

![Oscalytix hero](public/hero.png)

## Features
- Premier League, La Liga, Serie A, Bundesliga, Champions League, Ligue 1, Eredivisie, Primeira Liga, Championship and Brazil Serie A
- Standings, latest results and upcoming fixtures
- Match pages with team form and head-to-head
- Team pages with season stats
- AI match previews and summaries
- Goals, assists, cards, substitutions and lineups (Highlightly)
- Daily automatic data sync

## Tech stack
Next.js, TypeScript, Tailwind CSS, Supabase (Postgres), Gemini API, Vercel

## How it works
1. A daily scheduled job pulls data from football-data.org
2. The data is saved in Supabase, so page visits don't use the football API
3. Pages read from the database
4. AI text is generated on first view, then saved and reused
5. The AI is given only stored results, to reduce made-up details

## Run locally
1. `npm install`
2. Create `.env.local` with: `FOOTBALL_DATA_API_KEY`, `GEMINI_API_KEY`,
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
   `SUPABASE_SECRET_KEY`, `CRON_SECRET`, `HIGHLIGHTLY_API_KEY`
3. Run `supabase/schema.sql` in the Supabase SQL Editor (new projects only)
4. `npm run dev`

## Limitations
- Data refreshes once a day, so scores are not live
- Match events and lineups depend on a free API (100 requests a day)

Football data provided by [football-data.org](https://www.football-data.org).