import { supabaseAdmin } from "@/lib/supabase";

const MODEL = "gemini-3.5-flash-lite";

export type Match = {
  id: number;
  competition: string;
  utc_date: string;
  status: string;
  home_team_id: number;
  home_team: string;
  away_team_id: number;
  away_team: string;
  home_score: number;
  away_score: number;
};

async function form(match: Match, teamId: number) {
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
    const us = home ? m.home_score : m.away_score;
    const them = home ? m.away_score : m.home_score;
    const result = us > them ? "W" : us < them ? "L" : "D";
    return `${result} ${us}-${them} vs ${home ? m.away_team : m.home_team}`;
  });
}

export async function getSummary(match: Match): Promise<string | null> {
  try {
    const db = supabaseAdmin();
    const saved = await db.from("summaries").select("content").eq("match_id", match.id).maybeSingle();
    if (saved.data) return saved.data.content;

    const homeForm = await form(match, match.home_team_id);
    const awayForm = await form(match, match.away_team_id);

    const prompt = `Write a football match summary in under 90 words.
Use ONLY the facts below. Do not mention goalscorers, minutes, players, tactics or anything not listed.
Final score: ${match.home_team} ${match.home_score}-${match.away_score} ${match.away_team}
${match.home_team} previous results, newest first: ${homeForm.join(", ") || "none"}
${match.away_team} previous results, newest first: ${awayForm.join(", ") || "none"}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY!,
        },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );
    if (!res.ok) throw new Error(`Gemini error ${res.status}: ${await res.text()}`);

    const data = await res.json();
    const text: string | undefined = data.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("")
      .trim();
    if (!text) throw new Error("Gemini returned no text");

    await db.from("summaries").upsert({ match_id: match.id, content: text });
    return text;
  } catch (error) {
    console.error(error);
    return null;
  }
}