import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 5199, strictPort: true },
});
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const errors = [];
const btn = (page, name) => page.getByRole("button", { name, exact: true });
async function tab(width = 1440) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("http://127.0.0.1:5199/", { waitUntil: "networkidle" });
  return page;
}
try {
  const a = await tab(),
    b = await tab(390);
  await a.evaluate(() =>
    globalThis.navigator.serviceWorker.ready.then(() => true),
  );
  await a.context().setOffline(true);
  await a.reload();
  await btn(a, "Город").click();
  await a.locator(".art").evaluate((image) => image.decode());
  await btn(a, "Меню").click();
  await btn(a, "Настройки").click();
  await a.locator("select").first().selectOption("12");
  await a.locator("select").last().selectOption("0");
  await btn(a, "Закрыть").click();
  await a.locator(".profile").click();
  await a.locator("dialog input").fill("Детектив");
  await btn(a, "Аватар 3").click();
  await btn(a, "Закрыть").click();
  await btn(a, "Начать игру").click();
  await a.waitForSelector(".line");
  assert.equal(await a.locator(".player").count(), 12);
  await a.locator(".player").nth(1).click();
  await btn(a, "История голосований").click();
  await a.locator("textarea").fill("Проверить Льва");
  await a.reload();
  await a.locator(".resume").click();
  await btn(a, "История голосований").click();
  assert.equal(await a.locator("textarea").inputValue(), "Проверить Льва");
  assert.equal(await a.locator(".marks [aria-pressed=true]").count(), 1);
  await btn(a, "Закрыть").click();
  await a.waitForTimeout(850);
  await a.screenshot({ path: "shots/extended.png" });
  console.log("offline, notes, restore OK");
  let n = 0;
  while (await a.locator(".board").count()) {
    assert(n++ < 110);
    const active = a.locator(".player:enabled");
    if (await active.count()) {
      await active.first().click();
      if (await a.locator(".action .primary").isDisabled())
        await active.nth(1).click();
    }
    await a.locator(".action .primary").click();
  }
  await btn(a, "В меню").click();
  await a.locator(".profile").click();
  assert.equal(await a.locator("dialog details").count(), 1);
  await btn(a, "Закрыть").click();
  console.log("12 seats + stats OK");
  await a.context().setOffline(false);
  await a.reload();
  for (const p of [a, b]) await btn(p, "С друзьями").click();
  await btn(a, "Создать комнату").click();
  const code = await a.locator(".invite").innerText();
  await b.getByPlaceholder("Код комнаты").fill(code);
  await btn(b, "Присоединиться").click();
  await b.locator(".invite").waitFor();
  await btn(a, "Раздать роли").click();
  for (const p of [a, b]) await btn(p, "Включить микрофон").click();
  await Promise.all(
    [a, b].map((p) => p.getByText("В эфире · 1").waitFor({ timeout: 35000 })),
  );
  console.log("WebRTC audio connected");
  await b.locator("input").fill("Привет из комнаты");
  await b.locator("input").press("Enter");
  await a.getByText("Привет из комнаты").waitFor();
  await b.waitForTimeout(700);
  await b.screenshot({ path: "shots/room.png" });
  for (const p of [a, b]) await btn(p, "К голосованию").click();
  for (const p of [a, b]) {
    await p.locator(".phase").filter({ hasText: "Голосование" }).waitFor();
    await p.locator(".player:enabled").first().click();
    await p.locator(".action .primary").click();
  }
  await a.waitForSelector(".night");
  await b.waitForSelector(".night");
  console.log("room OK", errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
