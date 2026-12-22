import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const ROOT = join(import.meta.dir, "..");
let dir: string;

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "oxlint-portfolio-"));
  writeFileSync(
    join(dir, ".oxlintrc.json"),
    JSON.stringify({
      jsPlugins: [join(ROOT, "tools/oxlint-portfolio.mjs")],
      categories: { correctness: "off" },
      rules: { "portfolio/effect-cleanup": "error", "portfolio/lab-boundary": "error" },
    }),
  );
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

let files = 0;
/** The portfolio rules that fire on `code`, in order. */
function lint(code: string, path = "src/components/A.tsx"): string[] {
  const file = join(dir, `${files++}`, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, code);
  const run = Bun.spawnSync(
    [join(ROOT, "node_modules/.bin/oxlint"), "-c", join(dir, ".oxlintrc.json"), "-f", "json", file],
    { cwd: dir },
  );
  const { diagnostics } = JSON.parse(run.stdout.toString()) as { diagnostics: { code: string }[] };
  return diagnostics.map((d) => d.code.replace(/^portfolio\((.*)\)$/, "$1"));
}

const effect = (body: string, hook = "useEffect") => `${hook}(() => {\n${body}\n}, []);`;

describe("effect-cleanup", () => {
  test.each([
    ["interval", "setInterval(tick, 100);"],
    ["window timer", "const t = window.setTimeout(tick, 100);"],
    ["observer", "const io = new IntersectionObserver(cb); io.observe(el);"],
    ["listener", 'window.addEventListener("scroll", cb, { passive: true });'],
    ["optional listener", 'window.visualViewport?.addEventListener("resize", cb);'],
    ["gsap context", "gsap.context(() => {});"],
    ["ticker", "gsap.ticker.add(cb);"],
    ["inside a branch", "if (on) { setInterval(tick, 100); }"],
    ["bare return only", "if (!on) return; setInterval(tick, 100);"],
  ])("flags a %s without a cleanup", (_, body) => {
    expect(lint(effect(body))).toEqual(["effect-cleanup"]);
  });

  test.each([
    ["a cleanup", "const t = setInterval(tick, 100); return () => clearInterval(t);"],
    ["a once listener", 'v.addEventListener("seeked", cb, { once: true });'],
    ["work in a nested function", "ref.current = () => setTimeout(tick, 100);"],
    ["nothing left running", "setOpen(false);"],
  ])("accepts %s", (_, body) => {
    expect(lint(effect(body))).toEqual([]);
  });

  test("useGSAP reverts gsap itself, but not listeners", () => {
    expect(lint(effect("gsap.matchMedia();", "useGSAP"))).toEqual([]);
    expect(lint(effect('el.addEventListener("wheel", cb);', "useGSAP"))).toEqual([
      "effect-cleanup",
    ]);
  });
});

describe("lab-boundary", () => {
  const importLab = 'import X from "@/components/lab/intro/IntroLab"; X();';
  const linkLab = 'export const a = <a href="/lab/intro">Lab</a>;';

  test("keeps the site from importing or linking to a prototype", () => {
    expect(lint(importLab)).toEqual(["lab-boundary"]);
    expect(lint(linkLab)).toEqual(["lab-boundary"]);
  });

  test("leaves lab files and other words alone", () => {
    expect(lint(importLab, "src/app/(site)/lab/intro/page.tsx")).toEqual([]);
    expect(lint(linkLab, "src/components/lab/Nav.tsx")).toEqual([]);
    expect(lint('import x from "@/lib/label"; x("/labels");')).toEqual([]);
  });
});
