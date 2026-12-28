import { appendFileSync } from "node:fs";
import { reachOf } from "#/scripts/apps-reached.ts";
import { gitRun, pathsIn } from "#/scripts/git.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const storybook = "apps/storybook";
const configFile = "vite.config.ts";
const thisScript = "scripts/story-spec-affected.ts";

export type Decision = { readonly run: boolean; readonly reason: string };

export function decide(changed: readonly string[], projectRoot = repositoryRoot): Decision {
  if (changed.length === 0) return { run: true, reason: "no changed file is known" };
  const reaching = reachOf({
    projectRoot,
    configFile,
    apps: [storybook],
    configReadsFiles: false,
    testsAreInputs: true,
    decidedBy: [thisScript],
    changed,
  }).firstReaching(changed);
  return reaching === undefined
    ? {
        run: false,
        reason: `none of the ${changed.length} changed files reaches Storybook, its libraries or the Vitest config`,
      }
    : { run: true, reason: `${reaching} reaches Storybook, its libraries or the Vitest config` };
}

export function changedSince(base: string, cwd = repositoryRoot): string[] {
  const run = gitRun(["diff", "--name-only", "--no-renames", "-z", "--merge-base", base, "HEAD"], {
    cwd,
  });
  if (run.status !== 0) throw new Error(`git diff against ${base} failed:\n${run.stderr}`);
  return pathsIn(run.stdout);
}

if (import.meta.main) {
  const base = process.env.OSECHI_CHANGED_SINCE ?? "";
  const decision =
    base === ""
      ? { run: true, reason: "a run off a pull request runs it" }
      : decide(changedSince(base));
  process.stdout.write(`story spec: run=${decision.run}, ${decision.reason}\n`);
  const output = process.env.GITHUB_OUTPUT;
  if (output !== undefined) appendFileSync(output, `run=${decision.run}\n`);
}
