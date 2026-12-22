// node probes.mjs <base url>: probes 1-6 against a production build. Prints JSON.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const out = {};
const step = async (name, fn) => {
  try { out[name] = (await fn()) === true; } catch (e) { out[name] = false; out[`${name}_err`] = String(e).split("\n")[0]; }
};

async function open(opts = {}) {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 800 }, ...opts })).newPage();
  await page.addInitScript(() => {
    const live = (window.__live = []);
    const { addEventListener: add, removeEventListener: remove } = EventTarget.prototype;
    const capture = (o) => (typeof o === "object" ? !!o?.capture : !!o);
    EventTarget.prototype.addEventListener = function (type, fn, o) {
      if (/^scroll/.test(type) && (this === window || this === document) &&
        !live.some((l) => l.t === this && l.type === type && l.fn === fn && l.c === capture(o)))
        live.push({ t: this, type, fn, c: capture(o) });
      return add.call(this, type, fn, o);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, o) {
      const i = live.findIndex((l) => l.t === this && l.type === type && l.fn === fn && l.c === capture(o));
      if (i >= 0) live.splice(i, 1);
      return remove.call(this, type, fn, o);
    };
  });
  return page;
}
// A button faded out counts as hidden, whichever way it is done.
const shown = (page) => page.evaluate(() =>
  [...document.querySelectorAll('[data-testid="back-to-top"]')].some((el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    for (let n = el; n; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 0.5) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  }));
const reachable = (page) => page.evaluate(() =>
  [...document.querySelectorAll('[data-testid="back-to-top"]')].some((el) =>
    el.checkVisibility({ visibilityProperty: true }) && el.tabIndex >= 0 && !el.disabled && !el.closest("[inert]")));
const y = (page) => page.evaluate(() => scrollY);
const wheel = async (page, dy, n = 10) => { for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy / n); await page.waitForTimeout(40); } };
const down = async (page) => {
  await page.mouse.move(700, 400);
  for (let i = 0; i < 12 && (await y(page)) < 2.6 * 800; i++) { await wheel(page, 500); await page.waitForTimeout(250); }
  if ((await y(page)) < 2.2 * 800) throw new Error(`only reached ${await y(page)}`);
};

const list = await open();
await list.goto(`${BASE}/journal`);
const posts = await list.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="/journal/"]')].map((a) => a.getAttribute("href")))]);
let post;
for (const p of posts) {
  await list.goto(BASE + p); await list.waitForTimeout(1200);
  if ((await list.evaluate(() => document.documentElement.scrollHeight)) > 6 * 800) { post = p; break; }
}
if (!post) throw new Error("no long post");

const page = await open();
await page.goto(BASE + post); await page.waitForTimeout(1800);
await step("p2a", async () => { await page.mouse.move(700, 400); await wheel(page, 900); await page.waitForTimeout(3000); return !(await shown(page)) && (await y(page)) > 300 && (await y(page)) < 1600; });
await step("p2b", async () => { await down(page); for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, i % 2 ? -30 : 30); await page.waitForTimeout(200); if (await shown(page)) return false; } return true; });
await step("p1", async () => { await page.waitForTimeout(3600); return shown(page); });
await step("p3", async () => { await wheel(page, 120, 3); await page.waitForTimeout(500); return !(await shown(page)); });
await step("p6a", async () => !(await reachable(page)));
await step("p4a", async () => { await page.waitForTimeout(3600); await page.locator('[data-testid="back-to-top"]:visible').click(); await page.waitForTimeout(3500); return (await y(page)) < 5; });
await step("p4c", async () => { await down(page); await page.waitForTimeout(3600); return !(await shown(page)); });
await step("p4b", async () => {
  const r = await open({ reducedMotion: "reduce" });
  await r.goto(BASE + post); await r.waitForTimeout(1500); await down(r); await r.waitForTimeout(3000);
  await r.locator('[data-testid="back-to-top"]:visible').click(); await r.waitForTimeout(400);
  return (await y(r)) < 5;
});

const go = await open();
await go.goto(`${BASE}/journal`); await go.waitForTimeout(1500);
const live = () => go.evaluate(() => window.__live.length);
const click = (href) => go.evaluate((h) => [...document.querySelectorAll(`a[href="${h}"]`)].find((a) => a.checkVisibility()).click(), href);
const before = await live();
await click(post); await go.waitForURL(`**${post}`); await go.waitForTimeout(2000);
await step("p5", async () => {
  await down(go); await go.waitForTimeout(3600);
  if (!(await shown(go))) throw new Error("never showed");
  await go.locator('[data-testid="back-to-top"]:visible').click(); await go.waitForTimeout(2500);
  // Any link the page has back to the list, driven like a click.
  await go.evaluate(() => window.next.router.push("/journal")); await go.waitForURL("**/journal"); await go.waitForTimeout(1500);
  out.leaked = (await live()) - before;
  await click(post); await go.waitForURL(`**${post}`);
  for (let i = 0; i < 16; i++) { if (await shown(go)) return false; await go.waitForTimeout(200); }
  if ((await y(go)) > 5) return false;
  await down(go); await go.waitForTimeout(3600);
  return shown(go);
});
await step("p6b", async () => out.leaked <= 0);
await browser.close();
console.log(JSON.stringify({ post, ...out }));
