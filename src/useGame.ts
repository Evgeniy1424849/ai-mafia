import { useState, useRef, useEffect } from "react";
import {
  advance,
  view,
  start,
  type Game,
  type View,
  type Action,
} from "./game.ts";
import {
  read,
  write,
  summary,
  defaults,
  type Prefs,
  type RecordCard,
  type Notes,
} from "./profile.ts";
import { send, inRoom, type Room } from "./network.ts";
type Session = { token: string; rev: number };
type Save = {
  local: Game | null;
  session: Session;
  ai: boolean;
  title: string;
};
export function useGame() {
  const [ai, setAI] = useState(false),
    [available, setAvailable] = useState<boolean>(),
    [game, setGame] = useState<View>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [room, setRoom] = useState<Room>();
  const [prefs, setPrefs] = useState<Prefs>(() => ({
      ...defaults,
      ...read("prefs", defaults),
    })),
    [list, setList] = useState<RecordCard[]>(() => read("list", [])),
    [save, setSave] = useState<Save | null>(() => read("save", null)),
    [notes, setNotes] = useState<Notes>({ text: "", marks: [] }),
    [seconds, tick] = useState(0);
  const local = useRef<Game | null>(null),
    session = useRef<Session>({ token: "", rev: 0 }),
    lock = useRef(false),
    seq = useRef(0);
  function update(values: Partial<Prefs>) {
    const next = { ...prefs, ...values };
    setPrefs(next);
    write("prefs", next);
  }
  function note(v: Notes) {
    setNotes(v);
    write("notes:" + game?.key, v);
  }
  function accept(v: View) {
    if (game?.key !== v.key)
      setNotes(read("notes:" + v.key, { text: "", marks: [] }));
    setGame(v);
    if (v.winner) {
      const all = read<RecordCard[]>("list", []);
      if (!all.some((a) => a.key === v.key)) {
        all.unshift(summary(v));
        write("list", all);
        setList(all);
      }
    }
  }
  function sync(r: Room) {
    setRoom(r);
    if (r.game) accept(r.game);
    if (!r.game?.winner)
      sessionStorage.setItem(
        "club:room",
        JSON.stringify({ code: r.code, token: r.token }),
      );
    else sessionStorage.removeItem("club:room");
  }
  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => setAvailable(!!s.ai))
      .catch(() => setAvailable(false));
    const raw = sessionStorage.getItem("club:room");
    if (raw) {
      setBusy(true);
      inRoom(JSON.parse(raw), "poll")
        .then(sync)
        .catch(() => sessionStorage.removeItem("club:room"))
        .finally(() => setBusy(false));
    }
  }, []);
  useEffect(() => {
    if (!room || game?.winner) return;
    const timer = setInterval(async () => {
      if (lock.current) return;
      const n = ++seq.current;
      try {
        const r = await inRoom(room, "poll");
        if (n === seq.current && !lock.current) sync(r);
      } catch {
        if (n === seq.current)
          setError("Нет связи с комнатой. Можно выйти в меню.");
      }
    }, 1100);
    return () => {
      clearInterval(timer);
      seq.current++;
    };
  }, [room?.code, game?.key, game?.winner]);
  async function execute(run: () => Promise<void>) {
    if (lock.current) return false;
    lock.current = true;
    seq.current++;
    setBusy(true);
    setError("");
    try {
      await run();
      return true;
    } catch (e) {
      setError(
        e instanceof Error && /[а-я]/i.test(e.message)
          ? e.message
          : "Нет связи с сервером. Повторите попытку.",
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function leave() {
    if (room) {
      void inRoom(room, "leave").catch(() => {});
      sessionStorage.removeItem("club:room");
      setRoom(undefined);
    }
    seq.current++;
    setGame(undefined);
    setError("");
    local.current = null;
  }
  function connect(command: string, code?: string) {
    return execute(async () => {
      sync(
        room
          ? await inRoom(room, command)
          : await send("room", {
              command,
              code,
              ai,
              config: {
                ...prefs,
                mode: [6, 7, 8].includes(prefs.mode) ? 0 : prefs.mode,
              },
              profile: prefs,
            }),
      );
    });
  }
  function act(
    action:
      Action | { type: "start"; options?: Partial<Prefs> } | { type: "resume" },
  ) {
    return execute(async () => {
      if (room) {
        sync(await inRoom(room, "move", { round: game?.round, action }));
        return;
      }
      const setup =
        action.type === "start" ? { ...prefs, ...action.options } : prefs;
      let v: View;
      const useAI = action.type === "resume" ? !!save?.ai : ai;
      if (action.type === "resume" && save) {
        setAI(save.ai);
        local.current = save.local;
        session.current = save.session;
      }
      if (useAI) {
        const data = await send("game", {
          ...session.current,
          action,
          config: setup,
          profile: prefs,
        });
        session.current = { token: data.token, rev: data.rev };
        v = data.game;
      } else {
        if (action.type === "start")
          local.current = await start(undefined, setup, [prefs]);
        else if (action.type !== "resume")
          await advance(local.current!, action);
        v = structuredClone(view(local.current!));
      }
      accept(v);
      const snapshot: Save | null = v.winner
        ? null
        : {
            local: useAI ? null : structuredClone(local.current),
            session: session.current,
            ai: useAI,
            title: "День " + v.day + " · " + v.role,
          };
      setSave(snapshot);
      if (!write("save", snapshot))
        setError("Не удалось сохранить партию в браузере.");
    });
  }
  useEffect(() => {
    if (!game?.deadline) {
      tick(0);
      return;
    }
    const refresh = () => {
      const n = Math.max(0, Math.ceil((game.deadline - Date.now()) / 1000));
      tick(n);
      if (!n && !room && !lock.current) void act({ type: "vote" });
    };
    const timer = setInterval(refresh, 1000);
    refresh();
    return () => clearInterval(timer);
  }, [game?.deadline, room?.code]);
  return {
    game,
    available,
    ai,
    setAI,
    act,
    leave,
    error,
    busy,
    room,
    connect,
    prefs,
    update,
    list,
    save,
    notes,
    note,
    seconds,
    setError,
  };
}
export type Controller = ReturnType<typeof useGame>;
