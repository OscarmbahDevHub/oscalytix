import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const COMPETITIONS = ["PL", "PD", "SA", "BL1", "CL"];

type Team = { id: number | null; name: string | null };
type Row = {
  position: number;
  team: { id: number; name: string };
  playedGames: number;
  goalDifference: number;
  points: number;
};
type Match = {
  id: number;
  utcDate: string;
  status: string;
  stage: string;
  matchday: number | null;
  homeTeam: Team;
  awayTeam: Team;
  score: { fullTime: { home: number | null; away: number | null } };
};

async function football(path: string) {
  const res = await fetch(`https://api.football-data.org/v4/${path}`, {
    headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_API_KEY! },
  });
  if (!res.ok) throw new Error(`Football API error ${res.status}`);
  return res.json();
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }

  const code = request.nextUrl.searchParams.get("competition") ?? "PL";
  if (!COMPETITIONS.includes(code)) {
    return NextResponse.json({ error: "Unknown competition" }, { status: 400 });
  }

  try {
    const tableData = await football(`competitions/${code}/standings`);
    const matchData = await football(`competitions/${code}/matches`);
    const now = new Date().toISOString();

    const total = tableData.standings.find(
      (s: { type: string }) => s.type === "TOTAL"
    );
    const standings = (total?.table ?? []).map((r: Row) => ({
      competition: code,
      team_id: r.team.id,
      team_name: r.team.name,
      position: r.position,
      played: r.playedGames,
      goal_difference: r.goalDifference,
      points: r.points,
      updated_at: now,
    }));

    const matches = matchData.matches.map((m: Match) => ({
      id: m.id,
      competition: code,
      utc_date: m.utcDate,
      status: m.status,
      stage: m.stage,
      matchday: m.matchday,
      home_team_id: m.homeTeam.id,
      home_team: m.homeTeam.name,
      away_team_id: m.awayTeam.id,
      away_team: m.awayTeam.name,
      home_score: m.score.fullTime.home,
      away_score: m.score.fullTime.away,
      updated_at: now,
    }));

    const db = supabaseAdmin();
    const a = await db.from("standings").upsert(standings);
    if (a.error) throw new Error(a.error.message);
    const b = await db.from("matches").upsert(matches);
    if (b.error) throw new Error(b.error.message);

    return NextResponse.json({
      competition: code,
      teams: standings.length,
      matches: matches.length,
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}