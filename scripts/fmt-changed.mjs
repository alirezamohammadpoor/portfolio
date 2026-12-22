// Formats the files this branch adds, and the ones it changes that were
// formatted before. Most of the repo has not been through oxfmt yet; running
// it on such a file buries a small change in a rewrite of everything else.
import { execFileSync } from "node:child_process";

const OXFMT = "node_modules/.bin/oxfmt";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const lines = (text) => text.split("\n").filter(Boolean);

/** The file as it was at `base`, or null when the branch adds it. */
function before(base, file) {
  try {
    return execFileSync("git", ["show", `${base}:${file}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
}

function wasFormatted(file, source) {
  const formatted = execFileSync(OXFMT, [`--stdin-filepath=${file}`], {
    encoding: "utf8",
    input: source,
  });
  return formatted === source;
}

const base = git("merge-base", "origin/main", "HEAD").trim();
const changed = new Set([
  ...lines(git("diff", "--name-only", "--diff-filter=d", base)),
  ...lines(git("ls-files", "--others", "--exclude-standard")),
]);
const files = [];
const skipped = [];
for (const file of changed) {
  if (!/\.(tsx?|mjs|css|json)$/.test(file) || file === "src/sanity/types.ts") continue;
  const source = before(base, file);
  (source === null || wasFormatted(file, source) ? files : skipped).push(file);
}

if (files.length > 0) execFileSync(OXFMT, files, { stdio: "inherit" });
if (skipped.length > 0) {
  console.log(`Left alone, not formatted before this branch:\n  ${skipped.join("\n  ")}`);
}
