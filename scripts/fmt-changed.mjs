// Formats only the files this branch touches: most of the repo has not been
// through oxfmt yet, and a full run would conflict with every open branch.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);

const base = git("merge-base", "origin/main", "HEAD")[0];
const files = [
  ...new Set([
    ...git("diff", "--name-only", "--diff-filter=d", base),
    ...git("ls-files", "--others", "--exclude-standard"),
  ]),
].filter((file) => /\.(tsx?|mjs|css|json)$/.test(file) && existsSync(file));

if (files.length > 0) {
  execFileSync("node_modules/.bin/oxfmt", files, { stdio: "inherit" });
}
