import { supabaseAdmin } from "@/lib/supabase";
import type { Match } from "@/lib/summary";

const LEAGUES: Record<string, { name: string; country?: string }> = {
  PL: { name: "Premier League", country: "GB-ENG" },
  PD: { name: "La Liga", country: "ES" },
  SA: { name: "Serie A", country: "IT" },
  BL1: { name: "Bundesliga", country: "DE" },
  CL: { name: "UEFA Champions League" }, FL1: { name: "Ligue 1", country: "FR" }, DED: { name: "Eredivisie", country: "NL" }, PPL: { name: "Primeira Liga", country: "PT" }, ELC: { name: "Championship", country: "GB-ENG" }, BSA: { name: "Serie A", country: "BR" },
};

type Player = { name: string; number: number };
type Side = { formation: string; start: Player[]; subs: Player[] };
export type Details = {
  events: { time: string; type: string; home: boolean; player: string; assist: string | null; on: string | null }[];
  home: Side | null;
  away: Side | null;
};

async function api(path: string) {
  const res = await fetch(`https://soccer.highlightly.net/${path}`, {
    headers: { "x-rapidapi-key": process.env.HIGHLIGHTLY_API_KEY! },
  });
  if (!res.ok) throw new Error(`Highlightly error ${res.status}`);
  return res.json();
}

// The two providers spell team names differently
const words = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .split(/[^a-z]+/).filter((w) => w.length > 3);

const similar = (a: string, b: string) =>
  words(a).some((x) => words(b).some((y) => x.startsWith(y) || y.startsWith(x)));

async function load(match: Match): Promise<Details | null> {
  const league = LEAGUES[match.competition];
  const query = new URLSearchParams({
    leagueName: league.name,
    date: match.utc_date.slice(0, 10),
    limit: "100",
  });
  const list = await api(`matches?${query}`);

  // Same kickoff, same score and a matching team name
  const found = list.data.filter((m: any) =>
    (!league.country || m.country?.code === league.country) &&
    new Date(m.date).getTime() === new Date(match.utc_date).getTime() &&
    m.state?.score?.current === `${match.home_score} - ${match.away_score}` &&
    (similar(m.homeTeam.name, match.home_team!) || similar(m.awayTeam.name, match.away_team!))
  );
  if (found.length !== 1) return null;

  const { id, homeTeam } = found[0];
  const raw = await api(`matches/${id}`);
  const lineups = await api(`lineups/${id}`);
  const detail = Array.isArray(raw) ? raw[0] : raw;

  const side = (t: any): Side | null =>
    t?.initialLineup?.length
      ? { formation: t.formation, start: t.initialLineup.flat(), subs: t.substitutes ?? [] }
      : null;

  return {
    events: (detail?.events ?? []).map((e: any) => ({
      time: e.time,
      type: e.type,
      home: e.team.id === homeTeam.id,
      player: e.player,
      assist: e.assist,
      on: e.substituted,
    })),
    home: side(lineups.homeTeam),
    away: side(lineups.awayTeam),
  };
}

export async function getDetails(match: Match): Promise<Details | null> {
  const db = supabaseAdmin();
  const saved = await db.from("match_details").select("*").eq("match_id", match.id).maybeSingle();
  if (saved.error) return null;

  // Keep good data. Retry empty results only after 6 hours.
  if (saved.data) {
    const age = Date.now() - new Date(saved.data.fetched_at).getTime();
    if (saved.data.data?.events.length || age < 6 * 60 * 60 * 1000) return saved.data.data;
  }

  let data: Details | null = null;
  try {
    data = await load(match);
  } catch (error) {
    console.error(error);
  }
  await db.from("match_details").upsert({ match_id: match.id, data, fetched_at: new Date().toISOString() });
  return data;
}