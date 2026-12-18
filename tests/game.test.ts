import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  advance,
  choices,
  view,
  deal,
  dawn,
  tally,
  mob,
  cop,
  doc,
  town,
  perspective,
  deck,
  type Brain,
} from "../src/game.ts";
import { api, model } from "../server/api.ts";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
test("Раздача и тайна ролей", async () => {
  const g = await start();
  assert.deepEqual(g.roles.toSorted(), deck.toSorted());
  assert.equal(g.phase, "day");
  assert.equal(view(g).reveal, undefined);
  g.roles = [cop, doc, mob, mob, town, town, town];
  dawn(g, 5, 5, 3);
  assert.equal(g.alive.length, 7);
  assert.equal(g.chat.at(-2)?.text, "День 2. Этой ночью никто не выбыл");
  assert.ok(view(g).chat.at(-1)?.secret);
  assert.deepEqual(perspective(g, 0).checks, { 3: true });
  assert.equal(perspective(g, 1).checks, undefined);
  assert.equal(perspective(g, 2).partner, 3);
  assert.equal(perspective(g, 1).partner, undefined);
  assert.ok(perspective(g, 1).log.every((l) => !l.secret));
});
test("Ничья, относительное большинство, запрет голоса за себя", async () => {
  assert.equal(
    tally([
      [1, 2],
      [2, 1],
      [3, 2],
      [4, 1],
    ]),
    null,
  );
  assert.equal(
    tally([
      [1, 2],
      [2, 1],
      [3, 2],
      [4, 3],
      [5, 4],
    ]),
    2,
  );
  const g = deal();
  g.roles = [...deck];
  g.phase = "vote";
  await assert.rejects(advance(g, { type: "act", target: 0 }));
  await advance(g, { type: "act", target: 1 }, async ({ id }) => ({
    text: "",
    target: [1, 2, 1, 2, 5, 6, 4][id],
  }));
  assert.equal(g.alive.length, 7);
  assert.equal(g.phase, "night");
});
test("Общая цель мафии, защита и проверка", async () => {
  const g = deal();
  g.roles = [...deck];
  g.phase = "night";
  assert.deepEqual(choices(g, 0), [2, 3, 4, 5, 6]);
  assert.ok(choices(g, 3).includes(3));
  assert.ok(!choices(g, 2).includes(2));
  let attacks = 0;
  await advance(g, { type: "act", target: 6 }, async ({ role, phase }) => {
    if (role === mob && phase === "night") attacks++;
    return { target: role === doc ? 6 : 0, text: "Проверим голоса." };
  });
  assert.equal(attacks, 0);
  assert.equal(g.alive.length, 7);
  assert.equal(g.checks[0], true);
  assert.ok(!view(g).chat.some((l) => l.secret));
});
test("Комиссар получает результат даже в ночь своего выбывания", async () => {
  const g = deal();
  g.roles = [...deck];
  g.phase = "night";
  g.roles = [cop, mob, mob, doc, town, town, town];
  await advance(g, { type: "act", target: 1 }, async ({ role }) => ({
    target: role === mob ? 0 : 3,
    text: "Кто за кого?",
  }));
  assert.ok(!g.alive.includes(0));
  assert.ok(g.chat.some((l) => l.secret && l.text.includes("входит в мафию")));
  await assert.rejects(advance(g, { type: "say", text: "Тест" }));
  await advance(g, { type: "vote" });
  await advance(g, { type: "next" });
  assert.ok(g.history[0].votes.every(([a, b]) => a !== 0 && b !== 0));
});
test("Победа по паритету и устранение последней мафии", async () => {
  const g = deal();
  g.roles = [...deck];
  g.alive = [0, 1, 2, 3, 4];
  g.phase = "night";
  await advance(g, { type: "act", target: 4 }, async ({ role }) => ({
    text: "",
    target: role === doc ? 3 : 0,
  }));
  assert.equal(g.winner, mob);
  const h = deal();
  h.roles = [...deck];
  h.alive = [0, 2, 3];
  h.phase = "vote";
  await advance(h, { type: "act", target: 2 }, async () => ({
    text: "",
    target: 0,
  }));
  assert.equal(h.winner, "Мирные жители");
  assert.deepEqual(view(h).reveal, deck);
});
test("Тайм-аут и неверное решение модели", async () => {
  const g = await start(async () => {
    throw new DOMException("Timeout", "TimeoutError");
  });
  assert.ok(g.fallback);
  assert.equal(g.chat.length, 4);
  await advance(g, { type: "vote" });
  await advance(g, { type: "act", target: 1 }, async () => ({
    text: "",
    target: 999,
  }));
  assert.ok(g.fallback);
  assert.ok(g.history[0].votes.every(([a, b]) => a !== b && b >= 0 && b < 7));
});
test("Маршрут ИИ через имитацию OpenAI, полная партия", async (t) => {
  const original = globalThis.fetch;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      assert.equal(url, "https://api.openai.com/v1/chat/completions");
      const info = JSON.parse(
        JSON.parse(String(options.body)).messages[1].content,
      );
      const content = JSON.stringify({
        text: "Сравним голоса.",
        target: info.options[0] ?? null,
      });
      return Response.json({ choices: [{ message: { content } }] });
    },
  );
  const brain: Brain = model("test", "test");
  const handler = api(brain);
  const server = createServer((req, res) => handler(req, res, () => res.end()));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const url =
    "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/game";
  let token = "",
    rev = 0;
  async function post(type: string, target?: number) {
    const r = await original(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, rev, action: { type, target } }),
    });
    assert.equal(r.status, 200);
    const data = await r.json();
    token = data.token;
    rev = data.rev;
    assert.equal(data.game.fallback, false);
    assert.ok(!("roles" in data.game));
    return data.game;
  }
  let g = await post("start");
  while (!g.winner) {
    assert.ok(rev < 30);
    assert.equal(g.reveal, undefined);
    g = await post(
      g.phase === "day" ? "vote" : g.targets.length ? "act" : "next",
      g.targets[0],
    );
  }
  assert.equal(g.reveal.length, 7);
});
