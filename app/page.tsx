import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { supabasePublic } from "@/lib/supabase";

const LEAGUES = [
  { code: "PL", name: "Premier League" },
  { code: "PD", name: "La Liga" },
  { code: "SA", name: "Serie A" },
  { code: "BL1", name: "Bundesliga" },
  { code: "CL", name: "Champions League" }, { code: "FL1", name: "Ligue 1" }, { code: "DED", name: "Eredivisie" }, { code: "PPL", name: "Primeira Liga" }, { code: "ELC", name: "Championship" }, { code: "BSA", name: "Brazil Serie A" },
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

      <div className="text-sm">
        <div className="grid grid-cols-[2rem_1fr_2rem_2.5rem_2.5rem] gap-2 px-2 py-2 font-bold text-[#C4F582]">
          <span>#</span><span>Team</span><span>P</span><span>GD</span><span>Pts</span>
        </div>
        {(table.data ?? []).map((r) => (
          <Link
            key={r.team_id}
            href={`/team/${r.team_id}`}
            className="grid grid-cols-[2rem_1fr_2rem_2.5rem_2.5rem] gap-2 border-t border-white/10 px-2 py-3 hover:bg-white/10 active:bg-white/20"
          >
            <span>{r.position}</span>
            <span>{r.team_name}</span>
            <span>{r.played}</span>
            <span>{r.goal_difference}</span>
            <span className="font-bold">{r.points}</span>
          </Link>
        ))}
      </div>
    </>
  );
}

export default function Home({ searchParams }: { searchParams: Search }) {
  return (
    <main className="min-h-screen bg-[#131C2B] p-6 text-white">
      <div className="mx-auto max-w-4xl">
        <div className="relative mb-6 h-64 overflow-hidden rounded-2xl md:h-96">
          <Image
            src="/hero.png"
            alt="Floodlit football stadium at night"
            fill
            preload
            sizes="(max-width: 896px) 100vw, 896px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-[#131C2B] via-[#131C2B]/50 to-transparent" />
          <div className="absolute bottom-0 left-0 p-5">
            <h1 className="text-4xl font-bold md:text-5xl">OSCALYTIX</h1>
            <p className="font-bold text-[#C4F582]">SPORTS INTELLIGENCE</p>
            <p className="text-white/90">See Beyond the Score.</p>
          </div>
        </div>
        <Suspense fallback={<p>Loading...</p>}>
          <League searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}