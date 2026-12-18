import { continuation } from "../src/profile.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { league } from "../server/league.ts";
import { rooms } from "../server/rooms.ts";
import type { IncomingMessage, ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import {
  settings,
  deal,
  advance,
  view,
  stories,
  rolePack,
  roles,
  judge,
  illusion,
  doc,
  mob,
  cop,
  town,
} from "../src/game.ts";

test("Лига, участники, друзья, наблюдатель и результат игры", async () => {
  const service = league("1", true),
    table = rooms(undefined, service);
  const accounts = await Promise.all(
    ["Лилия", "Денис"].map(async (name) => {
      const req = { headers: { cookie: "" }, socket: {} } as IncomingMessage;
      const res = {
        setHeader(_key: string, v: string) {
          req.headers.cookie = v.split(";")[0];
        },
      } as ServerResponse;
      const password = randomUUID();
      await service.run({ command: "register", name, password }, req, res);
      const user = service.identity(req)!;
      const act = (command: string, target?: number, value?: string) =>
        service.run({ command, target, value }, req, res);
      await act("logout");
      assert.equal(service.identity(req), undefined);
      await service.run({ command: "login", name, password }, req, res);
      return { user, act };
    }),
  );
  const [one, two] = accounts;
  await one.act("friend", two.user.id);
  await two.act("friend", one.user.id);
  const send = async (command: string, person = one, data: object = {}) =>
    JSON.parse(
      JSON.stringify(
        await table(
          { command, ...data } as Parameters<typeof table>[0],
          person.user,
        ),
      ),
    );
  const a = await send("rated");
  await one.act("invite", two.user.id, a.code);
  const info = await two.act("info");
  assert.equal(info.invitations?.[0].code, a.code);
  const b = await send("join", two, { code: a.code });
  let current = await send("begin", one, a);
  assert.equal(current.game.reveal, undefined);
  const publicGame = await send("spectate", one, { code: a.code });
  assert.equal(publicGame.role, undefined);
  let n = 0;
  while (!current.game.winner) {
    assert(++n < 150);
    for (const [i, auth] of [a, b].entries()) {
      const next = await send("poll", accounts[i], auth);
      if (next.game.winner) {
        current = next;
        break;
      }
      const g = next.game,
        [target, second] = g.targets;
      if (g.waiting) continue;
      current = await send("move", accounts[i], {
        ...auth,
        round: g.round,
        action: {
          type:
            g.phase === "day" ? "vote" : target === undefined ? "next" : "act",
          target,
          second,
        },
      });
      if (current.game.winner) break;
    }
  }
  const result = await one.act("info");
  assert.ok(result.players?.every((p) => p.games === 1));
  await one.act("block", two.user.id);
  const newRoom = await send("rated");
  await assert.rejects(send("join", two, { code: newRoom.code }));
});
test("Кампания и набор ролей", () => {
  for (let chapter = 0; chapter < 3; chapter++) {
    const g = deal(settings({ mode: 7, chapter }));
    assert.equal(g.roles[0], stories[chapter].role);
  }
  for (let i = 9; i < 16; i++)
    assert.ok(rolePack(settings({ mode: 5, special: [i] })).includes(roles[i]));
});
test("Судья и обмен целей иллюзиониста", async () => {
  const g = deal();
  g.phase = "vote";
  g.roles = [judge, mob, mob, doc, cop, town, town];
  await advance(g, { type: "act", target: 1 }, async ({ id }) => ({
    text: "",
    target: [1, 2, 1, 2, 3, 4, 5][id],
  }));
  assert.equal(g.history[0].out, 1);
  const h = deal();
  h.roles = [illusion, mob, mob, doc, cop, town, town];
  h.phase = "night";
  await advance(h, { type: "act", target: 5, second: 6 }, async ({ id }) => ({
    text: "Доброе утро",
    target: id === 1 ? 5 : 0,
  }));
  assert.ok(view(h).alive.includes(5));
  assert.ok(!view(h).alive.includes(6));
});

test("Переход к следующей главе только после победы", () => {
  for (let chapter = 0; chapter < 3; chapter++) {
    const g = deal(settings({ mode: 7, chapter }));
    g.winner = mob;
    assert.equal(continuation(view(g), []).options.chapter, chapter);
    g.winner = town;
    const next = continuation(view(g), []);
    assert.equal(next.options.chapter, Math.min(chapter + 1, 2));
    assert.equal(next.message, stories[chapter].ending);
  }
});
