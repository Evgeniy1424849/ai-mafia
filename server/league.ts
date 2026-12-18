import { DatabaseSync } from "node:sqlite";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { mkdirSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { mafia, mob, type Game } from "../src/game.ts";
const hash = promisify(scrypt);
type Account = { id: number; name: string; clan: string; banned: number };
type Command = {
  command: string;
  name?: string;
  password?: string;
  target?: number;
  value?: string;
};
const season = () => new Date().toISOString().slice(0, 7);
export function league(moderator = "", memory = false) {
  let db: DatabaseSync;
  const sessions = new Map<string, { id: number; until: number }>();
  const attempts = new Map<string, { count: number; until: number }>();
  function open() {
    if (db) return db;
    if (!memory) mkdirSync(".mafia-data", { recursive: true });
    db = new DatabaseSync(memory ? ":memory:" : ".mafia-data/club.sqlite");
    db.exec(`
CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY,name TEXT NOT NULL,handle TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,digest BLOB NOT NULL,clan TEXT DEFAULT '',banned INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS relation(owner INTEGER,other INTEGER,kind TEXT,PRIMARY KEY(owner,other,kind));
CREATE TABLE IF NOT EXISTS results(game TEXT,player INTEGER,season TEXT,won INTEGER,PRIMARY KEY(game,player));
CREATE TABLE IF NOT EXISTS complaints(id INTEGER PRIMARY KEY,author INTEGER,subject INTEGER,reason TEXT,closed INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS invites(owner INTEGER,other INTEGER,code TEXT,expires INTEGER,PRIMARY KEY(owner,other));
`);
    return db;
  }
  function identity(req: IncomingMessage) {
    const key =
      req.headers.cookie?.match(/(?:^|; *)mafia_login=([a-f0-9]+)/)?.[1] ?? "";
    const session = sessions.get(key);
    if (!session || session.until < Date.now()) {
      sessions.delete(key);
      return;
    }
    return open()
      .prepare(
        "SELECT id,name,clan,banned FROM players WHERE id=? AND banned=0",
      )
      .get(session.id) as Account | undefined;
  }
  function blocked(a?: number, b?: number) {
    return !!(
      a &&
      b &&
      open()
        .prepare(
          "SELECT 1 FROM relation WHERE kind='block' AND ((owner=? AND other=?) OR (owner=? AND other=?))",
        )
        .get(a, b, b, a)
    );
  }
  function record(g: Game, accounts: (number | undefined)[]) {
    if (!g.winner || accounts.filter(Boolean).length < 2) return;
    accounts.forEach((account, id) => {
      if (account)
        open()
          .prepare("INSERT OR IGNORE INTO results VALUES(?,?,?,?)")
          .run(
            g.key,
            account,
            season(),
            Number(
              g.humans.includes(id) &&
                mafia(g.roles[id]) === (g.winner === mob),
            ),
          );
    });
  }
  async function run(
    input: Command,
    req: IncomingMessage,
    res: ServerResponse,
  ) {
    const { command: cmd, target = 0 } = input;
    let user = identity(req);
    if (cmd === "logout") {
      sessions.delete(
        req.headers.cookie?.match(/(?:^|; *)mafia_login=([a-f0-9]+)/)?.[1] ??
          "",
      );
      res.setHeader(
        "Set-Cookie",
        "mafia_login=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0",
      );
      return {};
    }
    if (cmd === "login" || cmd === "register") {
      const source = req.socket.remoteAddress ?? "local",
        now = Date.now();
      const limit = attempts.get(source);
      if (!limit || limit.until < now)
        attempts.set(source, { count: 1, until: now + 60000 });
      else if (++limit.count > 15)
        throw Error("Слишком много попыток. Подождите минуту.");
      const name = String(input.name ?? "").trim(),
        handle = name.toLowerCase(),
        password = input.password;
      if (
        !/^[а-яёa-z0-9_]{3,14}$/i.test(name) ||
        typeof password !== "string" ||
        password.length < 10 ||
        password.length > 128
      )
        throw Error(
          "Нужны имя из 3-14 букв или цифр и пароль от 10 до 128 знаков.",
        );
      const row = open()
        .prepare("SELECT * FROM players WHERE handle=?")
        .get(handle);
      const salt = String(row?.salt ?? randomBytes(16).toString("hex"));
      const digest = (await hash(password, salt, 64)) as Buffer;
      if (cmd === "register") {
        if (row) throw Error("Имя уже занято");
        open()
          .prepare(
            "INSERT INTO players(name,handle,salt,digest) VALUES(?,?,?,?)",
          )
          .run(name, handle, salt, digest);
      } else if (
        !row ||
        row.banned ||
        !timingSafeEqual(row.digest as Uint8Array, digest)
      )
        throw Error("Проверьте имя и пароль");
      user = open()
        .prepare("SELECT id,name,clan,banned FROM players WHERE handle=?")
        .get(handle) as Account;
      const key = randomBytes(32).toString("hex");
      sessions.set(key, { id: user.id, until: now + 86400000 });
      res.setHeader(
        "Set-Cookie",
        "mafia_login=" +
          key +
          "; HttpOnly; SameSite=Strict; Path=/api; Max-Age=86400",
      );
    }
    if (!user) return {};
    const id = user.id,
      admin = !!moderator && String(user.id) === moderator;
    const value = String(input.value ?? "").trim();
    if (cmd === "clan") {
      if (value && !/^[а-яёa-z0-9_]{2,12}$/i.test(value))
        throw Error("Название команды должно содержать 2-12 букв или цифр");
      user.clan = value.toUpperCase();
      open().prepare("UPDATE players SET clan=? WHERE id=?").run(user.clan, id);
    }
    if (
      ["friend", "remove", "block", "unblock", "report", "invite"].includes(cmd)
    ) {
      if (
        !Number.isInteger(target) ||
        target === id ||
        !open().prepare("SELECT id FROM players WHERE id=?").get(target)
      )
        throw Error("Игрок не найден");
      if (cmd === "friend" && !blocked(id, target))
        open()
          .prepare("INSERT OR IGNORE INTO relation VALUES(?,?,'friend')")
          .run(id, target);
      if (["remove", "block"].includes(cmd)) {
        open()
          .prepare(
            "DELETE FROM relation WHERE kind='friend' AND ((owner=? AND other=?) OR (owner=? AND other=?))",
          )
          .run(id, target, target, id);
        open()
          .prepare(
            "DELETE FROM invites WHERE (owner=? AND other=?) OR (owner=? AND other=?)",
          )
          .run(id, target, target, id);
      }
      if (cmd === "block")
        open()
          .prepare("INSERT OR IGNORE INTO relation VALUES(?,?,'block')")
          .run(id, target);
      if (cmd === "unblock")
        open()
          .prepare(
            "DELETE FROM relation WHERE owner=? AND other=? AND kind='block'",
          )
          .run(id, target);
      if (cmd === "report" && value)
        open()
          .prepare(
            "INSERT INTO complaints(author,subject,reason) VALUES(?,?,?)",
          )
          .run(id, target, value.slice(0, 230));
      if (
        cmd === "invite" &&
        /^[A-F0-9]{8}$/.test(value) &&
        !blocked(id, target)
      ) {
        const pair = open()
          .prepare(
            "SELECT COUNT(*) AS n FROM relation WHERE kind='friend' AND ((owner=? AND other=?) OR (owner=? AND other=?))",
          )
          .get(id, target, target, id);
        if (pair?.n !== 2) throw Error("Сначала добавьте игрока в друзья");
        open()
          .prepare("INSERT OR REPLACE INTO invites VALUES(?,?,?,?)")
          .run(id, target, value, Date.now() + 600000);
      }
    }
    if (admin && ["resolve", "ban", "restore"].includes(cmd)) {
      if (cmd === "resolve")
        open().prepare("UPDATE complaints SET closed=1 WHERE id=?").run(target);
      else if (target !== id)
        open()
          .prepare("UPDATE players SET banned=? WHERE id=?")
          .run(Number(cmd === "ban"), target);
    }
    const players = open()
      .prepare(
        `SELECT p.id,p.name,p.clan,count(r.game) AS games,coalesce(sum(r.won),0) AS wins,
1000+coalesce(sum(r.won*36-14),0) AS score FROM players p LEFT JOIN results r ON p.id=r.player AND season=?
WHERE p.banned=0 GROUP BY p.id ORDER BY score DESC,p.name`,
      )
      .all(season());
    return {
      user,
      season: season(),
      players,
      relations: open()
        .prepare(
          "SELECT * FROM relation WHERE owner=? OR (other=? AND kind='friend')",
        )
        .all(id, id),
      invitations: open()
        .prepare("SELECT owner,code FROM invites WHERE other=? AND expires>?")
        .all(id, Date.now()),
      admin,
      reports: admin
        ? open()
            .prepare(
              "SELECT c.id,c.reason,c.subject,p.name,p.banned FROM complaints c JOIN players p ON p.id=c.subject WHERE c.closed=0 OR p.banned=1",
            )
            .all()
        : [],
    };
  }
  return { identity, blocked, record, run };
}
export type League = ReturnType<typeof league>;
