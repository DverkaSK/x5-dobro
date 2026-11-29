/**
 * Кадры приложения для ролика: телефон 390×844, чёткость ×2.
 * По умолчанию снимает свежую сборку (сначала `npm run build`), открытую как будто на https://dverka.sk/ —
 * этот адрес и попадает в ссылку и QR-код куратора. Другой живой адрес — переменная APP.
 * Запуск из корня проекта: npx tsx video/scripts/capture.mts
 * Пишет в video/public/shots/*.png. Длинные экраны снимаются целиком (для прокрутки в кадре).
 */
import { chromium, type Page } from "@playwright/test";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const DOMAIN = "https://dverka.sk/";
const BASE = process.env.APP ?? DOMAIN;
const DIST = resolve("dist");
if (!process.env.APP && !existsSync(resolve(DIST, "index.html")))
  throw new Error("Нет сборки: сначала npm run build");
const OUT = resolve("video/public/shots");
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function phone(
  opts: {
    font?: "normal" | "large" | "xlarge";
    dark?: boolean;
    telegram?: boolean;
  } = {},
) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    colorScheme: opts.dark ? "dark" : "light",
    reducedMotion: "reduce",
    locale: "ru-RU",
    serviceWorkers: "block",
  });
  if (!process.env.APP)
    await ctx.route(`${DOMAIN}**`, (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      const file = resolve(DIST, "." + (path === "/" ? "/index.html" : path));
      return existsSync(file)
        ? route.fulfill({ path: file })
        : route.fulfill({ status: 404 });
    });
  const page = await ctx.newPage();
  await page.addInitScript((font) => {
    localStorage.setItem("yasnaya-pokupka:settings", JSON.stringify({ font }));
  }, opts.font ?? "normal");
  return page;
}

async function settle(page: Page) {
  await page.locator("main h1").first().waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Картинки с loading="lazy" грузим сразу, чтобы попали и в длинные снимки.
    const imgs = [...document.images];
    imgs.forEach((i) => (i.loading = "eager"));
    await Promise.race([
      Promise.all(imgs.map((i) => i.decode().catch(() => {}))),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
  });
  await page.waitForTimeout(400);
}

async function go(page: Page, hash: string) {
  await page.goto(BASE + hash);
  await page.waitForFunction(() => !/^#\/demo\/(?!tour)/.test(location.hash));
  await settle(page);
}

/** Где на экране кнопки и карточки (CSS px телефона 390×844) — туда в ролике «нажимает» палец. */
const boxes: Record<string, { x: number; y: number; w: number; h: number }> =
  {};
async function box(
  page: Page,
  name: string,
  locator: ReturnType<Page["locator"]>,
) {
  const b = await locator.first().boundingBox();
  if (!b) throw new Error(`нет на экране: ${name}`);
  boxes[name] = {
    x: Math.round(b.x),
    y: Math.round(b.y),
    w: Math.round(b.width),
    h: Math.round(b.height),
  };
}

async function shot(page: Page, name: string, full = false) {
  // В длинном снимке нижняя панель висела бы посередине — убираем её только на время снимка.
  const style = full
    ? await page.addStyleTag({
        content: ".tabbar,.topbar{position:static!important}",
      })
    : null;
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: full });
  await style?.evaluate((s) => (s as HTMLStyleElement).remove());
}

// Светлая тема, обычный браузер.
const p = await phone();
await go(p, "#/");
await shot(p, "home");
await box(p, "home.dishesTab", p.locator(".tabbar a").nth(1));
await go(p, "#/catalog");
await shot(p, "catalog");
await box(
  p,
  "catalog.grechka",
  p.locator('a.dish-card[href$="grechka-s-tushenkoy"]'),
);
await shot(p, "catalog-full", true);
await go(p, "#/dish/grechka-s-tushenkoy");
await shot(p, "dish");
await box(p, "dish.add", p.getByRole("button", { name: "Добавить в список" }));
await shot(p, "dish-full", true);
await go(p, "#/demo/plan");
await shot(p, "plan");
await box(p, "plan.money", p.locator("section.money"));
await shot(p, "plan-full", true);
await go(p, "#/demo/shop");
await shot(p, "shop-1");
await box(p, "shop.took", p.getByRole("button", { name: "Взял" }));
await box(
  p,
  "shop.route",
  p.locator("main").locator('ol, .route, [class*="dots"]').first(),
);
for (let i = 2; i <= 3; i++) {
  await p.getByRole("button", { name: "Взял" }).click();
  await settle(p);
  await shot(p, `shop-${i}`);
}
// Замена: идём по списку до товара, для которого приложение предлагает замену.
for (let i = 0; i < 10; i++) {
  await p.getByRole("button", { name: "Не нашёл" }).click();
  await p.waitForTimeout(500);
  if (await p.getByText("Можно взять это вместо:").isVisible()) {
    await settle(p);
    await shot(p, "shop-replace");
    break;
  }
  await p.getByRole("button", { name: "Назад", exact: true }).last().click();
  await p.getByRole("button", { name: "Взял" }).click();
  await p.waitForTimeout(300);
}
await go(p, "#/demo/checkout");
await shot(p, "checkout");
await box(
  p,
  "checkout.show",
  p.getByRole("button", { name: "Показать кассиру" }),
);
await p.getByRole("button", { name: "Показать кассиру" }).click();
await p.waitForTimeout(600);
await shot(p, "cashier");
await go(p, "#/demo/curator");
await shot(p, "curator");
// Координаты от верха страницы: в ролике длинный снимок прокручивается к блоку «Передать список».
await box(
  p,
  "curator.share",
  p.getByRole("heading", { name: "Передать список" }),
);
await shot(p, "curator-full", true);
await go(p, "#/demo/report");
await shot(p, "report");
await shot(p, "report-full", true);
await go(p, "#/fund");
await shot(p, "fund");

// Очень крупный шрифт.
const big = await phone({ font: "xlarge" });
await go(big, "#/demo/shop");
await shot(big, "shop-xlarge");

// Внутри Telegram, тёмная тема.
const tg = await phone({ dark: true });
const launch = new URLSearchParams({
  tgWebAppData: "auth_date=1&hash=x",
  tgWebAppVersion: "8.0",
  tgWebAppPlatform: "android",
  tgWebAppThemeParams: JSON.stringify({
    bg_color: "#17212b",
    text_color: "#ffffff",
  }),
});
await tg.goto(`${BASE}#${launch}`);
await settle(tg);
await shot(tg, "tg-home");
await go(tg, "#/demo/shop");
await shot(tg, "tg-shop");
await go(tg, "#/demo/plan");
await shot(tg, "tg-plan");

writeFileSync(
  resolve(OUT, "boxes.json"),
  JSON.stringify(boxes, null, 2) + "\n",
);
await browser.close();
console.log("Готово:", OUT);
