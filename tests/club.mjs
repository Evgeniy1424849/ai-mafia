import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(45000);
  const errors = [];
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  p.on("requestfailed", (r) => errors.push(r.url()));
  async function check() {
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
  }
  await p.goto("http://127.0.0.1:5188", { waitUntil: "networkidle" });
  const button = (name) => p.getByRole("button", { name, exact: true });
  await button("Город").click();
  await p.waitForTimeout(400);
  await check();
  await p.locator(".art").evaluate((image) => image.decode());
  await p.getByRole("button", { name: /Театр/ }).click();
  await p.locator("dialog button.option").first().click();
  await p.waitForSelector("canvas");
  await p.waitForSelector(".line:nth-of-type(5)");
  await p.waitForTimeout(3200);
  await check();
  await p.screenshot({ path: "shots/club.png" });
  await button("Приблизить").click();
  await button("Вернуть камеру").click();
  await p.setViewportSize({ width: 823, height: 901 });
  await p.waitForTimeout(1400);
  await check();
  await p.screenshot({ path: "shots/compact.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(1700);
  await check();
  await p.screenshot({ path: "shots/club-phone.png" });
  await button("Показать карточки").click();
  await button("В меню").click();
  await button("Выйти в меню").click();
  await button("Город").click();
  await check();
  await p.locator(".art").evaluate((image) => image.decode());
  await p.getByRole("button", { name: /Лига/ }).click();
  await button("Регистрация").waitFor();
  await check();
  console.log("City, campaign, camera, profile entrance OK");
} finally {
  await browser.close();
}
