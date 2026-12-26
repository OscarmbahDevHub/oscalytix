import { supabaseAdmin } from "@/lib/supabase";

const MODEL = "gemini-3.5-flash-lite";

export type Match = {
  id: number;
  competition: string;
  utc_date: string;
  status: string;
  home_team_id: number | null;
  home_team: string | null;
  away_team_id: number | null;
  away_team: string | null;
  home_score: number | null;
  away_score: number | null;
};

export type Game = { result: "W" | "D" | "L"; text: string };

// Last 5 finished games before this match
export async function getForm(match: Match, teamId: number): Promise<Game[]> {
  const { data, error } = await supabaseAdmin()
    .from("matches")
    .select("*")
    .eq("competition", match.competition)
    .eq("status", "FINISHED")
    .lt("utc_date", match.utc_date)
    .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
    .order("utc_date", { ascending: false })
    .limit(5);
  if (error) throw new Error(error.message);

  return (data as Match[]).map((m) => {
    const home = m.home_team_id === teamId;
    const us = (home ? m.home_score : m.away_score) ?? 0;
    const them = (home ? m.away_score : m.home_score) ?? 0;
    return {
      result: us > them ? "W" : us < them ? "L" : "D",
      text: `${us}-${them} vs ${home ? m.away_team : m.home_team}`,
    };
  });
}

// kind is "preview" before a match, "summary" after it
export async function getAnalysis(
  match: Match,
  kind: "preview" | "summary"
): Promise<string | null> {
  try {
    const db = supabaseAdmin();
    const saved = await db.from("summaries").select("content")
      .eq("match_id", match.id).eq("kind", kind).maybeSingle();
    if (saved.error) throw new Error(saved.error.message);
    if (saved.data) return saved.data.content;

    const list = (games: Game[]) =>
      games.map((g) => `${g.result} ${g.text}`).join(", ") || "none";
    const homeForm = await getForm(match, match.home_team_id!);
    const awayForm = await getForm(match, match.away_team_id!);

    const task =
      kind === "summary"
        ? `Write a football match summary in under 90 words.
Final score: ${match.home_team} ${match.home_score}-${match.away_score} ${match.away_team}`
        : `Write a football match preview in under 90 words. Do not predict a score.
Upcoming match: ${match.home_team} (home) vs ${match.away_team} (away)`;

    const prompt = `${task}
Use ONLY the facts given. Do not mention goalscorers, minutes, players, injuries or tactics.
${match.home_team} previous results, newest first: ${list(homeForm)}
${match.away_team} previous results, newest first: ${list(awayForm)}`;

    let res!: Response;
    // Try a backup model if the first one is busy
    for (const model of [MODEL, "gemini-3.1-flash-lite"]) {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": process.env.GEMINI_API_KEY!,
          },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      if (res.ok || (res.status !== 503 && res.status !== 429)) break;
    }
    if (!res.ok) throw new Error(`Gemini error ${res.status}: ${await res.text()}`);

    const data = await res.json();
    const text: string | undefined = data.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("")
      .trim();
    if (!text) throw new Error("Gemini returned no text");

    await db.from("summaries").upsert({ match_id: match.id, kind, content: text });
    return text;
  } catch (error) {
    console.error(error);
    return null;
  }
}