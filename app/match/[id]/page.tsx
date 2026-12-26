import Link from "next/link";
import { Suspense } from "react";
import { MatchCentre } from "./match-centre";
import { supabasePublic } from "@/lib/supabase";
import { getAnalysis, getForm, type Match } from "@/lib/summary";

const COLORS = { W: "bg-green-600", D: "bg-gray-500", L: "bg-red-600" };

const kickoff = (d: string) =>
  new Date(d).toLocaleString("en-GB", {
    weekday: "short", day: "numeric", month: "short",
    hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos",
  });

async function Analysis({ match, kind }: { match: Match; kind: "preview" | "summary" }) {
  const text = await getAnalysis(match, kind);
  return <p className="mt-2">{text ?? "Analysis not available right now."}</p>;
}

async function Team({ match, id, name }: { match: Match; id: number; name: string }) {
  const [games, row] = await Promise.all([
    getForm(match, id),
    supabasePublic().from("standings").select("position, points")
      .eq("competition", match.competition).eq("team_id", id).maybeSingle(),
  ]);

  return (
    <section className="rounded-xl bg-white/5 p-4">
      <h2 className="font-bold">{name}</h2>
      {row.data && (
        <p className="text-sm text-white/60">
          Now #{row.data.position} with {row.data.points} pts
        </p>
      )}
      <p className="mt-3 mb-1 text-sm text-[#C4F582]">Form going into this match</p>
      {games.length === 0 && <p className="text-sm">No earlier games.</p>}
      {games.map((g, i) => (
        <div key={i} className="flex items-center gap-2 py-1 text-sm">
          <span className={`w-6 rounded text-center font-bold ${COLORS[g.result]}`}>{g.result}</span>
          <span>{g.text}</span>
        </div>
      ))}
    </section>
  );
}

async function HeadToHead({ match }: { match: Match }) {
  const a = match.home_team_id;
  const b = match.away_team_id;
  const { data } = await supabasePublic().from("matches").select("*")
    .eq("status", "FINISHED").lt("utc_date", match.utc_date)
    .or(`and(home_team_id.eq.${a},away_team_id.eq.${b}),and(home_team_id.eq.${b},away_team_id.eq.${a})`)
    .order("utc_date", { ascending: false });

  return (
    <section className="mt-4 rounded-xl bg-white/5 p-4">
      <h2 className="font-bold text-[#C4F582]">Head-to-head this season</h2>
      {!data?.length && <p className="mt-2 text-sm">No earlier meetings.</p>}
      {(data as Match[] | null)?.map((m) => (
        <p key={m.id} className="mt-2 text-sm">
          {m.home_team} {m.home_score} - {m.away_score} {m.away_team}
        </p>
      ))}
    </section>
  );
}

async function Details({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await supabasePublic()
    .from("matches").select("*").eq("id", Number(id) || 0).maybeSingle();
  if (!data) return <p>Match not found.</p>;

  const match = data as Match;
  const { home_team_id: home, away_team_id: away } = match;
  const upcoming = ["SCHEDULED", "TIMED"].includes(match.status);
  const kind = match.status === "FINISHED" ? "summary" : upcoming ? "preview" : null;

  return (
    <>
      <div className="rounded-xl bg-white/5 p-6 text-center">
        <p className="text-sm text-white/60">{kickoff(match.utc_date)} (WAT)</p>
        <p className="mt-3 text-lg">{match.home_team ?? "TBD"}</p>
        <p className="my-2 text-4xl font-bold text-[#C4F582]">
          {!upcoming && match.home_score !== null
            ? `${match.home_score} - ${match.away_score}`
            : "vs"}
        </p>
        <p className="text-lg">{match.away_team ?? "TBD"}</p>
      </div>

      {match.status === "FINISHED" && (
        <Suspense fallback={<p className="mt-4">Loading events...</p>}>
          <MatchCentre match={match} />
        </Suspense>
      )}

      {home && away && (
        <>
          {kind && (
            <section className="mt-4 rounded-xl bg-white/5 p-4">
              <h2 className="font-bold text-[#C4F582]">
                AI match {kind}
              </h2>
              <Suspense fallback={<p className="mt-2">Analysing match...</p>}>
                <Analysis match={match} kind={kind} />
              </Suspense>
              <p className="mt-2 text-xs text-white/50">AI-generated from results data.</p>
            </section>
          )}

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Team match={match} id={home} name={match.home_team!} />
            <Team match={match} id={away} name={match.away_team!} />
          </div>

          <HeadToHead match={match} />
        </>
      )}
    </>
  );
}

export default function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="min-h-screen bg-[#131C2B] p-6 text-white">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="mb-4 inline-block text-[#C4F582]">← Back</Link>
        <Suspense fallback={<p>Loading match...</p>}>
          <Details params={params} />
        </Suspense>
      </div>
    </main>
  );
}