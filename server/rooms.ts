import type { League } from "./league.ts";
import { randomBytes, randomUUID } from "node:crypto";
import {
  start,
  view,
  person,
  settings,
  advance,
  type Game,
  type Person,
  type Brain,
  type Action,
  type Settings,
} from "../src/game.ts";
type Signal = { from: number; description: RTCSessionDescriptionInit };
type Seat = {
  account?: number;
  token: string;
  profile: Person;
  seen: number;
  voice: boolean;
  inbox: Signal[];
  left: boolean;
};
type Room = {
  rated: boolean;
  id: string;
  seats: Seat[];
  game?: Game;
  config: Settings;
  ai: boolean;
  busy: boolean;
  time: number;
};
type Request = {
  code: string;
  token: string;
  command: string;
  profile: Person;
  config: Settings;
  ai: boolean;
  enabled: boolean;
  round: number;
  action: Action;
  to: number;
  description: RTCSessionDescriptionInit;
};
export function rooms(brain: Brain | undefined, league: League) {
  const all = new Map<string, Room>();
  return async (input: Request, user?: { id: number; name: string }) => {
    const { command, token, code } = input;
    for (const [key, r] of all)
      if (Date.now() - r.time > 3600000) all.delete(key);
    const rated = command === "rated";
    if (rated && !user) throw Error("Для лиги войдите в клуб");
    const join = rated || command === "create" || command === "join";
    if (command === "list")
      return {
        tables: [...all.values()]
          .filter(
            (r) =>
              r.rated &&
              !r.game?.winner &&
              !r.seats.some((s) => league.blocked(s.account, user?.id)),
          )
          .map((r) => ({
            code: r.id,
            host: r.seats[0]?.profile.name,
            count: r.seats.length,
            size: r.config.size,
            started: !!r.game,
          })),
      };

    let room = all.get(code);
    if (command === "create" || rated) {
      if (all.size >= 100 || (input.ai && !brain))
        throw Error("Комнаты сейчас недоступны");
      const id = randomBytes(4).toString("hex").toUpperCase();
      room = {
        id,
        rated,
        seats: [],
        busy: false,
        config: rated
          ? settings({ size: 7, level: 2, seconds: 60 })
          : settings(input.config),
        ai: !!input.ai,
        time: Date.now(),
      };
      all.set(id, room);
    }
    if (!room) throw Error("Комната не найдена");
    const r = room;
    if (command === "spectate") {
      if (
        !r.rated ||
        !r.game ||
        r.seats.some((s) => league.blocked(s.account, user?.id))
      )
        throw Error("Наблюдение недоступно");
      const { players, phase, day, alive, chat, history, winner } = r.game;
      return {
        players,
        phase,
        day,
        alive,
        chat: chat.filter((l) => !l.secret),
        history,
        winner,
      };
    }
    if (join) {
      if (r.rated && !user) throw Error("Для участия в лиге нужен аккаунт");
      if (
        user &&
        r.seats.some(
          (s) => s.account === user.id || league.blocked(user.id, s.account),
        )
      )
        throw Error("Этот стол недоступен");

      if (r.game || r.busy || r.seats.length >= r.config.size)
        throw Error("Игра уже началась или нет мест");
      const profile = person(input.profile);
      if (user) profile.name = user.name;
      if (
        r.seats.some(
          (s) => s.profile.name.toLowerCase() === profile.name.toLowerCase(),
        )
      )
        profile.name =
          profile.name.slice(0, 9) + " " + randomBytes(2).toString("hex");
      r.seats.push({
        token: randomUUID(),
        account: user?.id,
        profile,
        seen: Date.now(),
        voice: false,
        inbox: [],
        left: false,
      });
    }
    const me = join
      ? r.seats.length - 1
      : r.seats.findIndex((s) => s.token === token && !s.left);
    const seat = r.seats[me];
    if (!seat || (seat.account && seat.account !== user?.id))
      throw Error("Войдите в комнату заново");
    r.time = seat.seen = Date.now();
    const bot = r.ai ? brain : undefined;
    if (command === "leave") {
      if (r.busy) throw Error("Подождите завершения хода");
      seat.voice = false;
      seat.left = true;
      if (!r.game) r.seats.splice(me, 1);
      else r.game.humans = r.game.humans.filter((i) => i !== me);
      if (r.seats.every((s) => s.left)) all.delete(r.id);
      return {};
    }
    if (command === "begin") {
      if (r.rated && r.seats.length < 2)
        throw Error("Для рейтинга нужны хотя бы двое");
      if (me !== 0 || r.game || r.busy) throw Error("Партию запускает ведущий");
      r.busy = true;
      try {
        r.game = await start(
          bot,
          r.config,
          r.seats.map((s) => s.profile),
        );
      } finally {
        r.busy = false;
      }
    }
    if (command === "move") {
      if (!r.game || input.round !== r.game.round || r.busy)
        throw Error("Обновляем состояние. Повторите ход.");
      r.busy = true;
      try {
        const game = structuredClone(r.game);
        await advance(game, input.action, bot, me);
        r.game = game;
      } finally {
        r.busy = false;
      }
    }
    const game = r.game;
    if (game && !r.busy && !game.winner && command === "poll") {
      const expired =
        game.phase === "day" &&
        game.deadline > 0 &&
        Date.now() >= game.deadline;
      const missing = game.humans.filter(
        (i) =>
          game.alive.includes(i) &&
          !game.ready[i] &&
          Date.now() - r.seats[i].seen > 45000,
      );
      if (
        expired ||
        missing.length ||
        (game.humans.every((i) => !game.alive.includes(i) || game.ready[i]) &&
          Object.keys(game.ready).length)
      ) {
        r.busy = true;
        try {
          game.humans = game.humans.filter((i) => !missing.includes(i));
          for (const i of missing) {
            r.seats[i].voice = false;
            r.seats[i].left = true;
          }
          if (expired) {
            game.phase = "vote";
            game.ready = {};
            game.deadline = 0;
            game.round++;
            game.word = null;
            game.chat.push({
              id: -1,
              text: "Время истекло. Начинается голосование.",
            });
          } else if (
            game.humans.length &&
            game.humans.every(
              (i) => !game.alive.includes(i) || game.ready[i],
            ) &&
            Object.keys(game.ready).length
          ) {
            const i = game.humans.find((i) => game.ready[i])!;
            const a = game.ready[i];
            delete game.ready[i];
            await advance(game, a, bot, i);
          }
        } finally {
          r.busy = false;
        }
      }
    }
    if (game?.winner && r.rated)
      league.record(
        game,
        r.seats.map((s) => s.account),
      );
    const canSpeak = (i: number) =>
      !game || (game.phase === "day" && game.alive.includes(i));
    if (command === "mic") {
      seat.voice = !!input.enabled && canSpeak(me);
      seat.inbox = [];
    }
    if (command === "signal") {
      const dest = r.seats[input.to];
      if (
        seat.voice &&
        dest?.voice &&
        canSpeak(me) &&
        canSpeak(input.to) &&
        dest.inbox.length < 32 &&
        ["offer", "answer"].includes(input.description.type)
      )
        dest.inbox.push({ from: me, description: input.description });
      return {};
    }
    if (command === "audio")
      return {
        peers: r.seats.flatMap((s, i) =>
          s.voice && i !== me && canSpeak(i) && Date.now() - s.seen < 10000
            ? [i]
            : [],
        ),
        inbox: seat.inbox.splice(0),
      };
    return {
      rated: r.rated,
      code: r.id,
      token: seat.token,
      me,
      config: r.config,
      ai: r.ai,
      busy: r.busy,
      players: r.seats.map((s) => s.profile),
      game: game ? view(game, me) : undefined,
    };
  };
}
