import { test } from "node:test";
import assert from "node:assert/strict";
import {
  deal,
  advance,
  view,
  mafia,
  don,
  doc,
  guard,
  press,
  peace,
  law,
  cop,
  mob,
  town,
  perspective,
  type Brain,
} from "../src/game.ts";
const config = { size: 10, level: 2, seconds: 0 };
function table() {
  const g = deal(config);
  g.roles = [don, mob, mob, doc, guard, press, law, peace, cop, town];
  return g;
}
test("Расширенные столы: раздача и численность команд", () => {
  for (const size of [7, 10, 11, 12]) {
    const g = deal({ ...config, size });
    assert.equal(g.players.length, size);
    assert.equal(g.roles.filter(mafia).length, size === 7 ? 2 : 3);
    if (size > 7)
      for (const role of [guard, don, law, peace, press])
        assert.equal(g.roles.filter((r) => r === role).length, 1);
  }
});
test("Дон, журналист, телохранитель и адвокат действуют в одну ночь", async () => {
  const g = table();
  g.phase = "night";
  g.humans = [0, 4, 5, 6];
  const bot: Brain = async ({ role }) => ({
    target: role === doc ? 3 : 0,
    text: "Поговорим?",
  });
  await assert.rejects(advance(g, { type: "act", target: 2, second: 8 }, bot));
  await advance(g, { type: "act", target: 9, second: 8 }, bot);
  await advance(g, { type: "act", target: 9 }, bot, 4);
  await assert.rejects(
    advance(g, { type: "act", target: 1, second: 1 }, bot, 5),
  );
  await advance(g, { type: "act", target: 1, second: 9 }, bot, 5);
  await advance(g, { type: "act", target: 7 }, bot, 6);
  assert.equal(g.alive.length, 10);
  assert.ok(view(g, 0).chat.some((l) => l.text.includes("служит комиссаром")));
  assert.ok(view(g, 5).chat.some((l) => l.text.includes("разных командах")));
  assert.ok(!view(g, 4).chat.some((l) => l.secret));
  assert.ok(
    !perspective(g, 1).log.some((l) => l.text.includes("служит комиссаром")),
  );
  assert.equal(g.immune, 7);
  g.phase = "vote";
  for (const id of g.humans)
    await advance(
      g,
      { type: "act", target: 7 },
      async ({ id }) => ({ target: id === 7 ? 0 : 7, text: "" }),
      id,
    );
  assert.ok(g.alive.includes(7));
  assert.equal(g.immune, undefined);
  assert.match(g.history[0].reason!, /Адвокат/);
});
test("Ночная переписка видна только мафии", async () => {
  const g = table();
  g.phase = "night";
  await advance(g, { type: "whisper", text: "Проверим Миру" });
  assert.equal(view(g).chat.length, 2);
  assert.equal(view(g, 2).chat.length, 2);
  assert.equal(view(g, 5).chat.length, 0);
  assert.equal(perspective(g, 7).log.length, 0);
});
test("Миротворец может отменить голосование только один раз", async () => {
  const g = table();
  g.humans = [7];
  g.phase = "vote";
  await advance(g, { type: "cancel" }, undefined, 7);
  assert.equal(g.phase, "night");
  assert.equal(g.history[0].out, null);
  g.phase = "vote";
  await assert.rejects(advance(g, { type: "cancel" }, undefined, 7));
});
test("Последнее слово доступно один раз", async () => {
  const g = table();
  g.phase = "vote";
  await advance(g, { type: "act", target: 4 }, async () => ({
    target: 0,
    text: "",
  }));
  assert.ok(view(g).last);
  await advance(g, { type: "last", text: "Помните мой голос." });
  assert.ok(!view(g).last);
  await assert.rejects(advance(g, { type: "last", text: "Ещё раз" }));
});
test("Случайные партии завершаются, роли остаются скрытыми и цели допустимы", async () => {
  for (let n = 0; n < 80; n++) {
    const g = deal({ ...config, size: [7, 10, 11, 12][n % 4], level: n % 3 });
    let count = 0;
    while (!g.winner) {
      assert.ok(++count < 400);
      const v = view(g);
      assert.equal(v.reveal, undefined);
      const [target, second] = v.targets;
      await advance(
        g,
        g.phase === "day"
          ? { type: "vote" }
          : target === undefined
            ? { type: "next" }
            : { type: "act", target, second },
      );
      assert.ok(
        g.chat.every((l) => typeof l.text === "string" && l.text.length),
      );
    }
    assert.equal(view(g).reveal!.length, g.config.size);
  }
});
