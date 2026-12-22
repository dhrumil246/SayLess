export type Reaction =
  "idle" | "puzzled" | "celebrating" | "listening" | "panicking";
export type Guess = {
  clue: string;
  guess: string;
  visualId?: string;
  reaction: Reaction;
  matched: boolean;
};
export type Game = {
  id: string;
  round: number;
  status: "playing" | "round_over" | "finished";
  target: string;
  forbidden: string[];
  secondsLeft: number;
  attemptsLeft: number;
  score: number;
  history: Guess[];
  hint?: string;
  blockedWord?: string;
  report?: {
    suggestion?: string;
    turningPoint?: string | null;
    misunderstanding?: string | null;
  };
};
export type Action = "start" | "clues" | "hint" | "next";
export async function request(
  action: Action,
  game: Game | null,
  text: string,
  requestId: string,
): Promise<Game> {
  const url =
    "/api/games" +
    (action === "start"
      ? ""
      : "/" + encodeURIComponent(game!.id) + "/" + action);
  const response = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(30000),
    headers: { "Content-Type": "application/json" },
    body:
      action === "start"
        ? undefined
        : JSON.stringify({
            requestId,
            round: game?.round,
            ...(action === "clues" ? { text } : {}),
          }),
  });
  if (!response.ok) throw Error("Request failed");
  const data = await response.json();
  if (
    data.status !== "finished" &&
    (!Array.isArray(data.history) ||
      !Array.isArray(data.forbidden) ||
      !Number.isFinite(data.secondsLeft))
  )
    throw Error("Invalid snapshot");
  return data;
}
