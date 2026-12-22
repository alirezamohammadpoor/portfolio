import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");

test("formats new and already formatted files, and leaves the rest alone", () => {
  const dir = mkdtempSync(join(tmpdir(), "fmt-changed-"));
  const run = (...cmd: string[]) => {
    const { exitCode, stderr } = Bun.spawnSync(cmd, { cwd: dir });
    if (exitCode !== 0) throw new Error(`${cmd.join(" ")}: ${stderr}`);
  };
  const git = (...args: string[]) =>
    run(
      "git",
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@example.com",
      "-c",
      "core.hooksPath=",
      ...args,
    );
  const write = (file: string, text: string) => writeFileSync(join(dir, file), text);
  const read = (file: string) => readFileSync(join(dir, file), "utf8");
  try {
    symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"));
    write(".gitignore", "node_modules\n");
    write("clean.ts", "export const a = 1;\n");
    write("never.ts", "export const a = 'one'\n");
    git("init", "-q");
    git("add", "-A");
    git("commit", "-qm", "base");
    git("update-ref", "refs/remotes/origin/main", "HEAD");

    write("clean.ts", "export const a = 1\n");
    write("never.ts", "export const a = 'two'\n");
    write("new.ts", "export const a = 'three'\n");
    run("node", join(ROOT, "scripts/fmt-changed.mjs"));

    expect(read("clean.ts")).toBe("export const a = 1;\n");
    expect(read("never.ts")).toBe("export const a = 'two'\n");
    expect(read("new.ts")).toBe('export const a = "three";\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
