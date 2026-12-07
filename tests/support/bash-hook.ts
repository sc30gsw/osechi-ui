import { spawnSync } from "node:child_process";
import { cpSync, existsSync, globSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const nodeThatRefusesSubpathImports = "/opt/node22/bin/node";

const hookRuntime = existsSync(nodeThatRefusesSubpathImports)
  ? nodeThatRefusesSubpathImports
  : process.execPath;

export const howTheHookRuns = `copied with every scripts/*.mjs into a package that maps no #/, and run on ${nodeThatRefusesSubpathImports} where it exists, which refuses #/, or else on the test's own Node`;

type HookRun = { status: number | null; said: string };

export function hookOn(hook: string, command: string): HookRun {
  const outsideThePackage = mkdtempSync(join(tmpdir(), "bash-hook-"));
  try {
    writeFileSync(join(outsideThePackage, "package.json"), "{}\n");
    for (const script of globSync("scripts/*.mjs", { cwd: repositoryRoot })) {
      cpSync(join(repositoryRoot, script), join(outsideThePackage, script));
    }
    const run = spawnSync(hookRuntime, [join(outsideThePackage, hook)], {
      input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
      encoding: "utf8",
    });
    return { status: run.status, said: run.stderr };
  } finally {
    rmSync(outsideThePackage, { recursive: true, force: true });
  }
}
