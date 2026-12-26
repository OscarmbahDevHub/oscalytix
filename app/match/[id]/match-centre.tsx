import { getDetails } from "@/lib/details";
import type { Match } from "@/lib/summary";

export async function MatchCentre({ match }: { match: Match }) {
  const details = await getDetails(match);
  if (!details) return <p className="mt-4 text-sm text-white/50">Match events not available.</p>;

  return (
    <>
      <section className="mt-4 rounded-xl bg-white/5 p-4">
        <h2 className="mb-2 font-bold text-[#C4F582]">Match events</h2>
        {details.events.map((e, i) => (
          <div key={i} className={`border-t border-white/10 py-2 text-sm ${e.home ? "text-left" : "text-right"}`}>
            <p><b>{e.time}&apos;</b> {e.type}: {e.type === "Substitution" ? `${e.on} for ${e.player}` : e.player}</p>
            {e.assist && <p className="text-white/50">Assist: {e.assist}</p>}
          </div>
        ))}
      </section>

      <div className="mt-4 grid grid-cols-2 gap-4">
        {[
          { name: match.home_team, side: details.home },
          { name: match.away_team, side: details.away },
        ].map(({ name, side }) => side && (
          <section key={name} className="rounded-xl bg-white/5 p-4 text-sm">
            <h2 className="font-bold">{name}</h2>
            <p className="mb-2 text-[#C4F582]">{side.formation}</p>
            {side.start.map((p) => <p key={p.number} className="py-0.5">{p.number}. {p.name}</p>)}
            <p className="mt-3 mb-1 text-white/50">Substitutes</p>
            {side.subs.map((p) => <p key={p.number} className="py-0.5 text-white/70">{p.number}. {p.name}</p>)}
          </section>
        ))}
      </div>
    </>
  );
}