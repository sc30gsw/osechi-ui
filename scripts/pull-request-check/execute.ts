import { randomInt } from "node:crypto";
import { existsSync, mkdtempSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { engineNames } from "#/scripts/browser-engines.ts";
import { storySpec } from "#/scripts/fails-first.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { git } from "#/scripts/git.ts";
import { environmentJudging, keptStoryRecords } from "#/scripts/repository.ts";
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
import { type Check, type CheckId, playsStories } from "#/scripts/pull-request-check/plan.ts";
import { configOf } from "#/scripts/pull-request-check/reads.ts";
import type { KnownRed, Seen } from "#/scripts/pull-request-check/record.ts";
import { whyIn } from "#/scripts/pull-request-check/why.ts";

export type Execute = (check: Check) => Promise<Seen>;
export type FailedOnBase = (
  check: Check,
  failed: readonly string[],
) => Promise<readonly KnownRed[]>;
export type Machine = { readonly execute: Execute; readonly failedOnBase: FailedOnBase };

const recordsOnBase = "node_modules/.cache/story-records";
const playgroundConfig = "e2e.config.ts";
const seedOfThisCommand = randomInt(2 ** 31);
const minute = 60_000;
const longest = 60 * minute;
const modelsAtOnce = Math.max(1, availableParallelism() - 1);
type Command = readonly [string, ...string[]];

const commandsAgainst = (base: string): Partial<Record<CheckId, readonly Command[]>> => ({
  static: [
    ["vp", "run", "check:lockfile"],
    ["vp", "check", "--deny-warnings"],
    ["vp", "run", "lint:solid"],
    ["vp", "run", "check:fallow"],
    ["vp", "run", "check:workflows"],
    ["node", "scripts/check-fixes-carry-tests.ts", base, "HEAD", mainRef],
    ["node", "scripts/check-fallow-audit.ts", base],
    ["node", "scripts/check-stylesheet-growth.ts", base],
  ],
  "fix proofs": [
    ["node", "scripts/check-raised-timeouts.ts", base, "HEAD", mainRef],
    ["node", "scripts/check-fails-first.ts", base, "HEAD", mainRef],
  ],
});

const engines: Partial<Record<CheckId, string>> = {
  "related tests": "chromium",
  "related e2e": "chromium",
  "changed stories": "chromium",
  "story spec": "chromium",
  "shared code": "webkit",
};

function runsOf({ id, files }: Check, storyRecords: string | undefined): Run[] {
  if (playsStories(id))
    return [
      {
        tool: "vitest",
        files: storyRecords === undefined ? [] : [...new Set([...files, storySpec])],
        projects: ["stories", "story spec"],
        timeoutMs: longest,
      },
    ];
  const e2e = Map.groupBy(
    files.filter((file) => file.endsWith(".e2e.ts")),
    configOf,
  );
  const vitest = files.filter((file) => !file.endsWith(".e2e.ts"));
  return [
    ...(vitest.length > 0 ? [{ tool: "vitest", files: vitest, timeoutMs: longest } as const] : []),
    ...[...e2e].map(
      ([config, own]) =>
        ({
          tool: "e2e",
          ...(config === playgroundConfig ? {} : { config }),
          files: own,
          timeoutMs: longest,
        }) as const,
    ),
  ];
}

function environmentOf(check: Check, root: string, storyRecords: string | undefined) {
  const { playedStories, unreachedComponents } = check;
  const recorded = storyRecords !== undefined && playsStories(check.id);
  return withTheTreesOwnBin(
    {
      ...cleanEnvironment(seedOfThisCommand),
      CI: "1",
      OSECHI_ENGINES: engines[check.id] ?? engineNames.join(" "),
      ...(recorded && { [keptStoryRecords]: storyRecords }),
      ...environmentJudging({ unreachedComponents, ...(recorded && { playedStories }) }),
    },
    root,
  );
}

async function checkModels(root: string, check: Check): Promise<Seen> {
  const waiting = [...check.files];
  const tests: Seen["tests"][number][] = [];
  const checkNext = async (): Promise<void> => {
    const file = waiting.shift();
    if (file === undefined) return;
    const started = Date.now();
    const seen = { file, name: "its state graph" };
    try {
      await checkedGraph(file, { root, timeoutMs: longest });
      tests.push({ ...seen, state: "passed" });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      process.stdout.write(`failed ${file}\n${message.slice(0, 1500)}\n`);
      tests.push({ ...seen, state: "failed", why: whyIn([message], root) });
    }
    process.stdout.write(`took ${check.id} ${file}: ${Date.now() - started} ms\n`);
    await checkNext();
  };
  await Promise.all(Array.from({ length: modelsAtOnce }, checkNext));
  return { check, exit: tests.some(({ state }) => state === "failed") ? 1 : 0, tests };
}

function exitOf(codes: readonly (number | undefined)[]): number | undefined {
  return codes.includes(undefined) ? undefined : (codes.findLast((code) => code !== 0) ?? 0);
}

export function executeIn(root: string, base: string, storyRecords?: string): Execute {
  const commands = commandsAgainst(base);
  return async (check) => {
    if (check.id === "models") return checkModels(root, check);
    const env = environmentOf(check, root, storyRecords);
    const steps = [
      ...(commands[check.id] ?? []).map(([command, ...args]) => async () => ({
        ...(await runCommand(command, args, root, env, longest)),
        tests: [],
      })),
      ...runsOf(check, storyRecords).map((run) => () => defaultExecute(run, root, env)),
    ];
    const seen: Seen["tests"][number][] = [];
    const codes: (number | undefined)[] = [];
    for (const [at, step] of steps.entries()) {
      const started = Date.now();
      const { end, output, tests } = await step();
      const name = commands[check.id]?.[at]?.join(" ") ?? "tests";
      process.stdout.write(`took ${check.id} ${name}: ${Date.now() - started} ms\n`);
      for (const { file, name: test, messages, state } of tests)
        if (state === "failed")
          process.stdout.write(`failed ${file} > ${test}\n${messages.join("\n").slice(0, 1500)}\n`);
      const code = end.kind === "exited" ? end.code : undefined;
      if (code !== 0) process.stderr.write(output);
      codes.push(code);
      seen.push(
        ...tests.map(({ file, name, messages, state, besideAnError }) => ({
          file,
          name,
          ...(state === "failed" ? { state, why: whyIn(messages, root) } : { state }),
          ...(besideAnError === true ? { besideAnError } : {}),
        })),
      );
    }
    return { check, exit: exitOf(codes), tests: seen };
  };
}

export function failedOnBaseIn(root: string, base: string): FailedOnBase {
  return async (check, failed) => {
    const tree = mkdtempSync(join(tmpdir(), "pull-request-check-base-"));
    git(["worktree", "add", "--quiet", "--detach", tree, base], { cwd: root });
    try {
      installIfNeeded(tree);
      const files = playsStories(check.id)
        ? check.files.filter((file) => existsSync(join(tree, file)))
        : failed;
      const { tests } = await executeIn(tree, base, join(tree, recordsOnBase))({ ...check, files });
      return tests.flatMap((test) =>
        test.state === "failed" && failed.includes(test.file)
          ? [{ check: check.id, file: test.file, name: test.name, why: test.why }]
          : [],
      );
    } finally {
      removeWorktree(root, tree);
    }
  };
}

export async function judged(
  check: Check,
  { execute, failedOnBase }: Machine,
  changed: readonly string[],
): Promise<{ readonly seen: Seen; readonly known: readonly KnownRed[] }> {
  process.stdout.write(
    `running ${check.id}${check.files.length === 0 ? "" : `, ${check.files.length} files`}\n`,
  );
  const seen = await execute(check);
  const failed = [
    ...new Set(seen.tests.filter(({ state }) => state === "failed").map(({ file }) => file)),
  ];
  if (failed.length === 0 || failed.some((file) => changed.includes(file)))
    return { seen, known: [] };
  process.stdout.write(`running ${failed.length} failed files again on the base\n`);
  return { seen, known: await failedOnBase(check, failed) };
}
