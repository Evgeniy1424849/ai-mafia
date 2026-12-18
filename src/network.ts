import type { Person, Settings, View } from "./game.ts";
export type Room = {
  rated?: boolean;
  code: string;
  token: string;
  me: number;
  config: Settings;
  players: Person[];
  busy: boolean;
  ai: boolean;
  game?: View;
};
export async function send(path: string, body: object) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(24000),
  });
  const data = await r.json();
  if (!r.ok)
    throw Error(
      data.error ??
        (r.status === 410
          ? "Срок хранения партии истёк."
          : "Не удалось выполнить ход."),
    );
  return data;
}
export const inRoom = (r: Room, command: string, data: object = {}) =>
  send("room", { token: r.token, code: r.code, command, ...data });
