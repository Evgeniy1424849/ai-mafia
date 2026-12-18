import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const [width, height, name] of [
    [1440, 900, "desktop"],
    [390, 844, "mobile"],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width === 390,
      hasTouch: width === 390,
    });
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    page.on("requestfailed", (r) => errors.push(r.url()));
    page.setDefaultTimeout(12000);
    await page.goto("http://127.0.0.1:5188/", { waitUntil: "networkidle" });
    const snap = async (s) => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: "shots/" + name + "-" + s + ".png" });
    };
    const button = (text) =>
      page.getByRole("button", { name: text, exact: true });
    async function check() {
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
    }
    await check();
    await snap("menu");
    await button("Как играть").click();
    await button("Закрыть").click();
    await button("Деморежим").click();
    await button("Закрыть").click();
    await button("Начать игру").click();
    await page.waitForSelector(".line:nth-of-type(4)");
    await page.waitForTimeout(300);
    await check();
    await snap("game");
    const input = page.locator("input");
    await input.fill("Алиса, что думаешь?");
    if (width === 390) {
      await page.setViewportSize({ width, height: 404 });
      await page.waitForTimeout(250);
      const box = await input.boundingBox();
      assert(box.y + box.height <= 404);
      await snap("keyboard");
      await page.setViewportSize({ width, height });
    }
    await input.press("Enter");
    await page.waitForSelector(".line:nth-of-type(6)");
    assert.equal(
      await page.locator(".line strong").last().textContent(),
      "Алиса",
    );
    let steps = 0,
      watched = false;
    while (await page.locator(".board").count()) {
      assert(++steps < 120);
      if (await page.locator(".restart").count()) watched = true;
      const active = page.locator(".player:enabled");
      if (await active.count()) await active.first().click();
      if (steps === 2) await snap("vote");
      if (steps === 3 && (await page.locator(".night").count()))
        await snap("night");
      await page.locator(".action .primary").click();
      await check();
    }
    await page.waitForSelector(".result");
    console.log(
      name,
      steps,
      watched,
      await page.locator("h2").textContent(),
      errors,
    );
    assert.equal(await page.locator(".row").count(), 7);
    await snap("end");
    await button("Новая игра").click();
    await page.waitForSelector(".line:nth-of-type(4)");
    assert.equal(await page.locator(".line").count(), 3);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
