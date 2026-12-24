import { Suspense } from "react";

type Row = {
  position: number;
  team: { id: number; name: string };
  playedGames: number;
  goalDifference: number;
  points: number;
};

async function Standings() {
  const res = await fetch(
    "https://api.football-data.org/v4/competitions/PL/standings",
    { headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_API_KEY! } }
  );

  if (!res.ok) {
    return <p>Could not load the table (error {res.status}).</p>;
  }

  const data = await res.json();
  const table: Row[] = data.standings[0].table;

  return (
    <table className="w-full text-left">
      <thead className="text-[#C4F582]">
        <tr>
          <th className="py-2">#</th>
          <th>Team</th>
          <th>P</th>
          <th>GD</th>
          <th>Pts</th>
        </tr>
      </thead>
      <tbody>
        {table.map((row) => (
          <tr key={row.team.id} className="border-t border-white/10">
            <td className="py-2">{row.position}</td>
            <td>{row.team.name}</td>
            <td>{row.playedGames}</td>
            <td>{row.goalDifference}</td>
            <td className="font-bold">{row.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#131C2B] p-6 text-white">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold">OSCALYTIX</h1>
        <p className="mb-6 text-[#C4F582]">See Beyond the Score.</p>
        <Suspense fallback={<p>Loading table...</p>}>
          <Standings />
        </Suspense>
      </div>
    </main>
  );
}