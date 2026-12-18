import { mafia, mob, stories, type Role, type View } from "./game.ts";
export const defaults = {
  name: "Игрок",
  avatar: 0,
  seconds: 0,
  size: 7,
  level: 1,
  music: 32,
  effects: 55,
  voice: false,
  speed: 450,
  rain: true,
  mode: 0,
  special: [9, 10, 12] as number[],
  chapter: 0,
};
export type Prefs = typeof defaults;
export function read<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem("club:" + key) ?? "null") ?? initial;
  } catch {
    return initial;
  }
}
export function write(key: string, value: unknown) {
  try {
    localStorage.setItem("club:" + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function summary(g: View) {
  const win = (g.winner === mob) === mafia(g.role);
  const votes = g.history.flatMap((b, d) =>
    b.votes
      .filter(([i]) => i === g.me)
      .map(([, x]) => ({
        day: d + 1,
        name: g.players[x].name,
        right: mafia(g.reveal![x]) !== mafia(g.role),
      })),
  );
  const correct = votes.filter((v) => v.right).length;
  const mistakes = votes
    .filter((v) => !v.right)
    .map(
      (v) => "День " + v.day + ". Ваш голос против союзника (" + v.name + ").",
    );
  return {
    key: g.key,
    mode: g.config.mode,
    chapter: g.config.chapter,
    players: g.players.map((p) => p.name),
    replay: g.chat,
    history: g.history,
    win,
    role: g.role,
    date: new Date().toLocaleDateString("ru"),
    utcDay: new Date().toISOString().slice(0, 10),
    days: g.day,
    correct,
    count: votes.length,
    survived: g.alive.includes(g.me),
    mistakes,
    winner: g.winner,
  };
}
export type RecordCard = ReturnType<typeof summary>;
export function progress(list: RecordCard[]) {
  const xp = list.reduce(
    (n, v) => n + 25 + (v.win ? 50 : 0) + v.correct * 5,
    0,
  );
  const achievements = [
    ["Первая победа", list.some((x) => x.win)],
    ["Точный расчёт", list.some((x) => x.count >= 2 && x.correct === x.count)],
    ["До конца", list.some((x) => x.survived && x.win)],
    [
      "По обе стороны",
      list.some((x) => x.win && mafia(x.role)) &&
        list.some((x) => x.win && !mafia(x.role)),
    ],
    ["Завсегдатай", list.length >= 10],
  ] as const;
  function stat(role?: Role) {
    const games = list.filter((x) => !role || x.role === role);
    return games.length
      ? games.filter((x) => x.win).length +
          " из " +
          games.length +
          " (" +
          Math.round((games.filter((x) => x.win).length * 100) / games.length) +
          "%)"
      : "Нет партий";
  }
  const streak = list.findIndex((x) => !x.win);
  const favorite = [...new Set(list.map((x) => x.role))].sort(
    (a, b) =>
      list.filter((y) => y.role === b).length -
      list.filter((y) => y.role === a).length,
  )[0];
  return {
    streak: streak < 0 ? list.length : streak,
    favorite,
    xp,
    level: 1 + Math.floor(xp / 200),
    achievements,
    stat,
  };
}
export type Notes = {
  links?: [number, number][];
  marks: number[];
  text: string;
};

export function continuation(g: View, list: RecordCard[]) {
  const record = summary(g);
  const chapter = g.config.chapter ?? 0;
  const series = list.filter((x) => x.mode === 6);
  const turn = series.length % 3;
  const advance =
    g.config.mode === 7 && record.win && chapter + 1 < stories.length;
  const tournament = g.config.mode === 6;
  const message =
    g.config.mode === 7 && record.win
      ? stories[chapter].ending
      : tournament
        ? turn
          ? "Серия продолжается"
          : series.slice(0, 3).filter((x) => x.win).length >= 2
            ? "Турнир выигран"
            : "Турнир завершён без победы"
        : "";
  const action = advance
    ? "Следующая глава"
    : tournament
      ? turn
        ? "Следующая партия"
        : "Новый турнир"
      : "Новая игра";
  const options: Partial<Prefs> = advance
    ? { ...g.config, chapter: chapter + 1 }
    : tournament
      ? { mode: 6, level: turn }
      : g.config;
  return { record, message, action, options };
}
