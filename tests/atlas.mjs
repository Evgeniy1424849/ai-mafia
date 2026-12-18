import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
const failures = [];
const destinations = [
  "Классика",
  "Игра с друзьями",
  "Профиль",
  "Клуб игроков",
  "Задание дня",
  "Детектив",
  "Обучение",
  "Коллекция",
  "Кампания",
];
try {
  for (const [width, height, tag] of [
    [1440, 900, "city"],
    [390, 844, "city-mobile"],
    [823, 901, "city-tablet"],
    [1024, 768, "city-wide"],
    [320, 568, "city-small"],
    [844, 390, "city-side"],
  ]) {
    const mobile = width <= 823 || height < 500;
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(10000);
    p.on("console", (m) => {
      if (m.type() === "error") failures.push(m.text());
    });
    p.on("pageerror", (e) => failures.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) failures.push(r.url());
    });
    p.on("requestfailed", (r) => failures.push(r.url()));
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const home = "http://127.0.0.1:5188/";
    await p.goto(home + (width === 1440 || width === 390 ? "#city" : ""), {
      waitUntil: "networkidle",
    });
    async function checkMenu() {
      await btn("Начать игру").waitFor();
      assert.equal(p.url(), home);
      assert.equal(await p.locator(".district").count(), 0);
    }
    await checkMenu();
    if (width === 1440 || width === 390) {
      await btn("Город").click();
      await p.locator(".art").evaluate((i) => i.decode());
      await p.reload({ waitUntil: "networkidle" });
      await checkMenu();
    }
    await btn("Город").click();
    await p.locator(".art").evaluate((i) => i.decode());
    await p.evaluate(() => document.fonts.ready);
    const snap = async (name) =>
      p.screenshot({ path: "shots/" + name + ".png", animations: "disabled" });
    await snap(tag);
    const pins = p.locator(".pin");
    assert.equal(await pins.count(), 9);
    const issues = await p.evaluate(() => {
      const errors = [];
      const markers = [
        ...document.querySelectorAll(
          ".caption,.pin,.mapHead button,.mapHead h2,.mapFoot button,.sound",
        ),
      ]
        .map((e) => [
          e.textContent || e.getAttribute("aria-label") || e.className,
          e.getBoundingClientRect(),
        ])
        .filter(([, r]) => r.width);
      markers.forEach(([name, r], i) => {
        if (
          r.left < 0 ||
          r.top < 0 ||
          r.right > window.innerWidth ||
          r.bottom > window.innerHeight
        )
          errors.push(name + " outside");
        for (const [other, v] of markers.slice(i + 1))
          if (
            Math.min(v.right, r.right) - Math.max(v.left, r.left) > 1 &&
            Math.min(v.bottom, r.bottom) - Math.max(v.top, r.top) > 1
          )
            errors.push(name + " overlaps " + other);
      });
      if (document.documentElement.scrollWidth > window.innerWidth)
        errors.push("overflow");
      if (
        window.getComputedStyle(document.querySelector(".district")).opacity !==
        "1"
      )
        errors.push("invisible");
      return errors;
    });
    console.log(tag, issues);
    failures.push(...issues);
    if (width === 1440) {
      await p.keyboard.press("Tab");
      await p.locator(".pin:focus-visible").waitFor();
      await p.locator(".brief").waitFor();
      await p.keyboard.press("Enter");
      await p.getByRole("dialog", { name: "Классика" }).waitFor();
      await p.keyboard.press("Escape");
      await p.locator("dialog").waitFor({ state: "hidden" });
      await p.locator(".facades polygon").first().click();
      await p.getByRole("dialog", { name: "Классика" }).waitFor();
      await btn("Закрыть").click();
      await pins.first().hover();
      await p.locator(".brief").waitFor();
      await p.waitForTimeout(500);
      assert.equal(
        await p.locator(".facades polygon[data-lit=true]").count(),
        1,
      );
      await snap("city-hover");
      await p.mouse.move(20, 200);
    }
    if (width === 1440 || width === 390) {
      for (const [i, dest] of destinations.entries()) {
        const marker = pins.nth(i);
        if (mobile) await marker.tap();
        else await marker.click();
        const d = p.getByRole("dialog", { name: dest, exact: true });
        await d.waitFor();
        assert((await d.innerText()).trim().length > dest.length);
        if (i === 8) await snap(tag + "-case");
        await btn("Закрыть").click();
        await d.waitFor({ state: "hidden" });
      }
      await btn("Скрыть метки").click();
      assert.equal(await pins.count(), 0);
      await btn("Показать метки").click();
      await btn("Все локации").click();
      await p.locator(".directory button").nth(1).click();
      await btn("Создать комнату").waitFor();
      await btn("Закрыть").click();
      await btn("Настройки").click();
      await btn("Закрыть").click();
      await btn("Включить звук").click();
      await btn("Выключить звук").click();
      await btn("Меню").click();
      await btn("Начать игру").waitFor();
      await btn("Город").click();
      await pins.first().waitFor();
      await p.keyboard.press("Escape");
      await btn("Город").waitFor();
    }
    await p.close();
  }
  assert.deepEqual(failures, []);
  console.log("All locations, layouts, controls OK");
} finally {
  await b.close();
}
