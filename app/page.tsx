import Link from "next/link";
import { Suspense } from "react";
import { supabasePublic } from "@/lib/supabase";

const LEAGUES = [
  { code: "PL", name: "Premier League" },
  { code: "PD", name: "La Liga" },
  { code: "SA", name: "Serie A" },
  { code: "BL1", name: "Bundesliga" },
  { code: "CL", name: "Champions League" },
];

type Search = Promise<{ league?: string }>;
type Match = {
  id: number;
  utc_date: string;
  home_team: string | null;
  away_team: string | null;
  home_score: number | null;
  away_score: number | null;
};

const day = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lagos",
  });

function Matches({ title, list }: { title: string; list: Match[] }) {
  return (
    <section className="rounded-xl bg-white/5 p-4">
      <h2 className="mb-2 font-bold text-[#C4F582]">{title}</h2>
      {list.length === 0 && <p>No matches yet.</p>}
      {list.map((m) => (
        <Link
          key={m.id}
          href={`/match/${m.id}`}
          className="flex justify-between gap-3 border-t border-white/10 py-2 text-sm hover:bg-white/10"
        >
          <span>
            {m.home_team ?? "TBD"}{" "}
            <b>{m.home_score === null ? "vs" : `${m.home_score} - ${m.away_score}`}</b>{" "}
            {m.away_team ?? "TBD"}
          </span>
          <span className="shrink-0 text-white/50">{day(m.utc_date)}</span>
        </Link>
      ))}
    </section>
  );
}

async function League({ searchParams }: { searchParams: Search }) {
  const { league } = await searchParams;
  const code = LEAGUES.find((l) => l.code === league)?.code ?? "PL";
  const db = supabasePublic();

  const [table, results, fixtures] = await Promise.all([
    db.from("standings").select("*").eq("competition", code).order("position"),
    db.from("matches").select("*").eq("competition", code).eq("status", "FINISHED")
      .order("utc_date", { ascending: false }).limit(5),
    db.from("matches").select("*").eq("competition", code).in("status", ["SCHEDULED", "TIMED"])
      .order("utc_date").limit(5),
  ]);

  const error = table.error ?? results.error ?? fixtures.error;
  if (error) return <p>Could not load data: {error.message}</p>;

  return (
    <>
      <nav className="mb-6 flex flex-wrap gap-2">
        {LEAGUES.map((l) => (
          <Link
            key={l.code}
            href={`/?league=${l.code}`}
            className={`rounded-full px-4 py-2 text-sm ${
              l.code === code ? "bg-[#C4F582] font-bold text-[#131C2B]" : "bg-white/10"
            }`}
          >
            {l.name}
          </Link>
        ))}
      </nav>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Matches title="Latest results" list={results.data ?? []} />
        <Matches title="Next fixtures" list={fixtures.data ?? []} />
      </div>

      <table className="w-full text-left text-sm">
        <thead className="text-[#C4F582]">
          <tr><th className="py-2">#</th><th>Team</th><th>P</th><th>GD</th><th>Pts</th></tr>
        </thead>
        <tbody>
          {(table.data ?? []).map((r) => (
            <tr key={r.team_id} className="border-t border-white/10">
              <td className="py-2">{r.position}</td>
              <td><Link href={`/team/${r.team_id}`}>{r.team_name}</Link></td>
              <td>{r.played}</td>
              <td>{r.goal_difference}</td>
              <td className="font-bold">{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export default function Home({ searchParams }: { searchParams: Search }) {
  return (
    <main className="min-h-screen bg-[#131C2B] p-6 text-white">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold">OSCALYTIX</h1>
        <p className="font-bold text-[#C4F582]">SPORTS INTELLIGENCE</p>
        <p className="mb-6 text-[#C4F582]">See Beyond the Score.</p>
        <Suspense fallback={<p>Loading...</p>}>
          <League searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}