// Commit messages and PR descriptions carry no AI attribution.
//   attribution.mjs message <file>     the commit-msg hook (.githooks)
//   attribution.mjs range <base>       CI: every commit since <base>
//   attribution.mjs body               CI: the PR description in $PR_BODY
//   attribution.mjs strip              CI: prints $PR_BODY without its footer
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const PATTERNS = [
  /^co-authored-by:.*\b(claude|anthropic|copilot|cursor|codex|openai|gemini)\b.*$/im,
  /^claude-session:.*$/im,
  /^.*(?<![a-z])generated (with|by)\b.{0,4}\bclaude\b.*$/im,
  /^.*claude\.ai\/code\/session_.*$/im,
];

/** The first line that credits an AI tool, or null. */
export function attributionIn(text) {
  for (const pattern of PATTERNS) {
    const line = text.match(pattern)?.[0];
    if (line) return line.trim();
  }
  return null;
}

/**
 * `text` without the attribution that ends it, and the rule above that. The
 * GitHub connection agents use appends one after the description is sent. Only
 * the end is cut: a credit in the middle of the text is left for the check.
 */
export function stripFooter(text) {
  const lines = text.trimEnd().split(/\r?\n/);
  if (!attributionIn(lines.at(-1))) return text;
  while (lines.length > 0 && (!lines.at(-1).trim() || attributionIn(lines.at(-1)))) lines.pop();
  if (/^\s*-{3,}\s*$/.test(lines.at(-1) ?? "")) lines.pop();
  return stripFooter(lines.join("\n").trimEnd());
}

/** What `mode` has to say about its input: a list of problems. */
function problems(mode, arg) {
  if (mode === "message") {
    const line = attributionIn(readFileSync(arg, "utf8"));
    return line ? [line] : [];
  }
  if (mode === "body") {
    const line = attributionIn(process.env.PR_BODY ?? "");
    return line ? [`PR description: ${line}`] : [];
  }
  if (mode === "range") {
    const log = execFileSync("git", ["log", "--format=%h%x00%an <%ae>%x00%B%x01", `${arg}..HEAD`], {
      encoding: "utf8",
    });
    return log
      .split("\x01")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .flatMap((entry) => {
        const [sha, author, message] = entry.split("\0");
        const line = attributionIn(message);
        return [
          ...(line ? [`${sha}: ${line}`] : []),
          ...(/claude|anthropic/i.test(author) ? [`${sha}: authored by ${author}`] : []),
        ];
      });
  }
  throw new Error(`Unknown mode: ${mode}`);
}

if (process.argv[1] === import.meta.filename && process.argv[2] === "strip") {
  process.stdout.write(stripFooter(process.env.PR_BODY ?? ""));
} else if (process.argv[1] === import.meta.filename) {
  const found = problems(process.argv[2], process.argv[3]);
  if (found.length > 0) {
    console.error(`This repo carries no AI attribution. Remove:\n  ${found.join("\n  ")}`);
    process.exit(1);
  }
}
