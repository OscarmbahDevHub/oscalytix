import Link from "next/link";
import { Suspense } from "react";
import { supabasePublic } from "@/lib/supabase";
import { getSummary, type Match } from "@/lib/summary";

async function Summary({ match }: { match: Match }) {
  const text = await getSummary(match);
  return <p className="mt-2">{text ?? "Summary not available right now."}</p>;
}

async function Details({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await supabasePublic()
    .from("matches").select("*").eq("id", Number(id) || 0).maybeSingle();
  if (!data) return <p>Match not found.</p>;

  const match = data as Match;
  const finished = match.status === "FINISHED";

  return (
    <>
      <div className="rounded-xl bg-white/5 p-6 text-center">
        <p className="text-lg">{match.home_team ?? "TBD"}</p>
        <p className="my-2 text-4xl font-bold text-[#C4F582]">
          {finished ? `${match.home_score} - ${match.away_score}` : "vs"}
        </p>
        <p className="text-lg">{match.away_team ?? "TBD"}</p>
      </div>

      {finished && (
        <section className="mt-4 rounded-xl bg-white/5 p-4">
          <h2 className="font-bold text-[#C4F582]">AI match summary</h2>
          <Suspense fallback={<p className="mt-2">Analysing match...</p>}>
            <Summary match={match} />
          </Suspense>
          <p className="mt-2 text-xs text-white/50">AI-generated from results data.</p>
        </section>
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