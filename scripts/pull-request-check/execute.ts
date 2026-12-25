import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import { git } from "#/scripts/git.ts";
import type { Run } from "#/scripts/skill-checks.ts";
import {
  cleanEnvironment,
  defaultExecute,
  installIfNeeded,
  removeWorktree,
  runCommand,
  withTheTreesOwnBin,
} from "#/scripts/worktree-run.ts";
import { mainRef } from "#/scripts/pull-request-check/base.ts";
import type { Check, CheckId } from "#/scripts/pull-request-check/plan.ts";
import type { KnownRed, Seen } from "#/scripts/pull-request-check/record.ts";

export type Execute = (check: Check) => Promise<Seen>;
export type FailedOnBase = (
  check: Check,
  failed: readonly string[],
) => Promise<readonly KnownRed[]>;

const minute = 60_000;
const longest = 60 * minute;
type Command = readonly [string, ...string[]];

const commandsAgainst = (base: string): Partial<Record<CheckId, readonly Command[]>> => ({
  static: [
    ["vp", "run", "check:lockfile"],
    ["vp", "check", "--deny-warnings"],
    ["vp", "run", "lint:solid"],
    ["vp", "run", "check:fallow"],
    ["node", "scripts/check-fixes-carry-tests.ts", base, "HEAD", mainRef],
    ["node", "scripts/check-fallow-audit.ts", base],
  ],
  "fix proofs": [
    ["node", "scripts/check-raised-timeouts.ts", base, "HEAD", mainRef],
    ["node", "scripts/check-fails-first.ts", base, "HEAD", mainRef],
  ],
});

const engines: Partial<Record<CheckId, string>> = {
  "related e2e": "chromium",
  "story spec": "chromium",
  "shared code": "webkit",
};

function configOf(file: string): string {
  if (file.startsWith("apps/storybook/")) return "e2e.storybook.config.ts";
  if (file.startsWith("apps/stylex-consumer/")) return "e2e.stylex.config.ts";
  if (posix.dirname(file) !== "apps/playground/tests/dev") return "e2e.config.ts";
  return file.endsWith("-agent.model.e2e.ts") ? "e2e.agents.config.ts" : "e2e.dev.config.ts";
}

function runsOf({ id, files }: Check): Run[] {
  if (id === "story spec")
    return [{ tool: "vitest", files: [], projects: ["stories", "story spec"], timeoutMs: longest }];
  const e2e = Map.groupBy(
    files.filter((file) => file.endsWith(".e2e.ts")),
    configOf,
  );
  const vitest = files.filter((file) => !file.endsWith(".e2e.ts"));
  return [
    ...(vitest.length > 0 ? [{ tool: "vitest", files: vitest, timeoutMs: longest } as const] : []),
    ...[...e2e].map(
      ([config, own]) => ({ tool: "e2e", config, files: own, timeoutMs: longest }) as const,
    ),
  ];
}

export function executeIn(root: string, base: string): Execute {
  const commands = commandsAgainst(base);
  return async (check) => {
    const only = engines[check.id];
    const env = withTheTreesOwnBin(
      { ...cleanEnvironment(), ...(only === undefined ? {} : { OSECHI_ENGINES: only }) },
      root,
    );
    const steps = [
      ...(commands[check.id] ?? []).map(([command, ...args]) => async () => ({
        ...(await runCommand(command, args, root, env, longest)),
        tests: [],
      })),
      ...runsOf(check).map((run) => () => defaultExecute(run, root, env)),
    ];
    const seen: Seen["tests"][number][] = [];
    let exit: number | undefined = 0;
    for (const [at, step] of steps.entries()) {
      const started = Date.now();
      const { end, output, tests } = await step();
      const name = commands[check.id]?.[at]?.join(" ") ?? "tests";
      process.stdout.write(`took ${check.id} ${name}: ${Date.now() - started} ms\n`);
      for (const { file, name: test, messages, state } of tests)
        if (state === "failed")
          process.stdout.write(`failed ${file} > ${test}\n${messages.join("\n").slice(0, 1500)}\n`);
      const code = end.kind === "exited" ? end.code : undefined;
      if (code !== 0) {
        process.stderr.write(output);
        exit = code;
      }
      seen.push(...tests.map(({ file, name, state }) => ({ file, name, state })));
    }
    return { check, exit, tests: seen };
  };
}

export function failedOnBaseIn(root: string, base: string): FailedOnBase {
  return async (check, failed) => {
    const tree = mkdtempSync(join(tmpdir(), "pull-request-check-base-"));
    git(["worktree", "add", "--quiet", "--detach", tree, base], { cwd: root });
    try {
      installIfNeeded(tree);
      const { tests } = await executeIn(tree, base)({ ...check, files: failed });
      return tests.flatMap(({ file, name, state }) => (state === "failed" ? [{ file, name }] : []));
    } finally {
      removeWorktree(root, tree);
    }
  };
}
