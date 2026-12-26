import Link from "next/link";
import { Suspense } from "react";
import { supabasePublic } from "@/lib/supabase";
import type { Match } from "@/lib/summary";

const COLORS = { W: "bg-green-600", D: "bg-gray-500", L: "bg-red-600" };
const NAMES: Record<string, string> = {
  PL: "Premier League", PD: "La Liga", SA: "Serie A",
  BL1: "Bundesliga", CL: "Champions League", FL1: "Ligue 1", DED: "Eredivisie", PPL: "Primeira Liga", ELC: "Championship", BSA: "Brazil Serie A",
};

const day = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", timeZone: "Africa/Lagos",
  });

function List({ title, list }: { title: string; list: Match[] }) {
  return (
    <section className="mt-4 rounded-xl bg-white/5 p-4">
      <h2 className="mb-2 font-bold text-[#C4F582]">{title}</h2>
      {list.length === 0 && <p className="text-sm">No matches.</p>}
      {list.map((m) => (
        <Link key={m.id} href={`/match/${m.id}`}
          className="flex justify-between gap-3 border-t border-white/10 py-2 text-sm">
          <span>
            {m.home_team ?? "TBD"}{" "}
            <b>{m.status === "FINISHED" ? `${m.home_score} - ${m.away_score}` : "vs"}</b>{" "}
            {m.away_team ?? "TBD"}
          </span>
          <span className="shrink-0 text-white/50">{day(m.utc_date)}</span>
        </Link>
      ))}
    </section>
  );
}

async function Team({ params }: { params: Promise<{ id: string }> }) {
  const teamId = Number((await params).id) || 0;
  const db = supabasePublic();
  const [table, games] = await Promise.all([
    db.from("standings").select("*").eq("team_id", teamId),
    db.from("matches").select("*")
      .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
      .order("utc_date"),
  ]);

  const matches = (games.data ?? []) as Match[];
  const rows = table.data ?? [];
  const first = matches[0];
  const name =
    rows[0]?.team_name ??
    (first?.home_team_id === teamId ? first.home_team : first?.away_team);
  if (!name) return <p>Team not found.</p>;

  const finished = matches.filter((m) => m.status === "FINISHED");
  const upcoming = matches.filter((m) => ["SCHEDULED", "TIMED"].includes(m.status));

  const played = finished.map((m) => {
    const home = m.home_team_id === teamId;
    const us = (home ? m.home_score : m.away_score) ?? 0;
    const them = (home ? m.away_score : m.home_score) ?? 0;
    const result: "W" | "D" | "L" = us > them ? "W" : us < them ? "L" : "D";
    return { us, them, result };
  });

  const count = (r: string) => played.filter((p) => p.result === r).length;
  const stats = [
    ["Played", played.length],
    ["Won", count("W")],
    ["Drawn", count("D")],
    ["Lost", count("L")],
    ["Goals for", played.reduce((t, p) => t + p.us, 0)],
    ["Goals against", played.reduce((t, p) => t + p.them, 0)],
  ];

  return (
    <>
      <h1 className="text-3xl font-bold">{name}</h1>
      {rows.map((r) => (
        <p key={r.competition} className="text-white/60">
          {NAMES[r.competition]}: #{r.position}, {r.points} pts
        </p>
      ))}

      <div className="mt-4 grid grid-cols-3 gap-2">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-white/5 p-3 text-center">
            <p className="text-2xl font-bold text-[#C4F582]">{value}</p>
            <p className="text-xs text-white/60">{label}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-white/50">All competitions on Oscalytix.</p>

      <p className="mt-4 mb-2 font-bold">Form (oldest to newest)</p>
      <div className="flex gap-1">
        {played.slice(-10).map((p, i) => (
          <span key={i} className={`w-7 rounded py-1 text-center text-sm font-bold ${COLORS[p.result]}`}>
            {p.result}
          </span>
        ))}
      </div>

      <List title="Next fixtures" list={upcoming.slice(0, 5)} />
      <List title="Recent results" list={finished.slice(-5).reverse()} />
    </>
  );
}

export default function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="min-h-screen bg-[#131C2B] p-6 text-white">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="mb-4 inline-block text-[#C4F582]">← Back</Link>
        <Suspense fallback={<p>Loading team...</p>}>
          <Team params={params} />
        </Suspense>
      </div>
    </main>
  );
}