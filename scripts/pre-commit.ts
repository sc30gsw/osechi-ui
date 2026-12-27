import { spawn } from "node:child_process";
import { join } from "node:path";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";

export const ceilingSeconds = 30;
export const ceilingSecondsInCi = 60;

export const hookCommand = "node scripts/pre-commit.ts";

export type Step = {
  readonly name: string;
  readonly command: string;
  readonly args: readonly string[];
  readonly whenSlow?: string;
};

export type Ceiling = { readonly ms: number; readonly refuses: boolean };

type Ended =
  | { readonly kind: "exited"; readonly code: number }
  | { readonly kind: "killed"; readonly signal: string }
  | { readonly kind: "not started"; readonly reason: string }
  | { readonly kind: "over ceiling" };

export const commitSteps: readonly Step[] = [
  {
    name: "vp check --deny-warnings",
    command: installedVp,
    args: ["check", "--deny-warnings"],
  },
  { name: "vp run lint:solid", command: installedVp, args: ["run", "lint:solid"] },
  {
    name: "rules tests",
    command: process.execPath,
    args: [join(repositoryRoot, "scripts/commit-rules.ts")],
    whenSlow:
      "vp test --project rules --reporter=default gives each rules file's time; add the slow files to slowRuleFiles in scripts/commit-rules.ts.",
  },
];

export function ceilingIn(env: NodeJS.ProcessEnv): Ceiling {
  const refuses = env.CI === "true";
  return { ms: (refuses ? ceilingSecondsInCi : ceilingSeconds) * 1000, refuses };
}

const forwardedSignals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

function stopGroup(pid: number | undefined, signal: NodeJS.Signals): void {
  if (pid === undefined) return;
  try {
    process.kill(-pid, signal);
  } catch {
    return;
  }
}

function runStep(step: Step, deadline: number | undefined): Promise<Ended> {
  return new Promise((resolve) => {
    const child = spawn(step.command, step.args, {
      cwd: repositoryRoot,
      stdio: "inherit",
      detached: true,
    });
    const forward = (signal: NodeJS.Signals) => stopGroup(child.pid, signal);
    for (const signal of forwardedSignals) process.on(signal, forward);
    const settle = (ended: Ended) => {
      clearTimeout(timer);
      for (const signal of forwardedSignals) process.off(signal, forward);
      resolve(ended);
    };
    const timer =
      deadline === undefined
        ? undefined
        : setTimeout(
            () => {
              stopGroup(child.pid, "SIGKILL");
              settle({ kind: "over ceiling" });
            },
            Math.max(0, deadline - Date.now()),
          );
    child.on("error", (error) => settle({ kind: "not started", reason: error.message }));
    child.on("exit", (code, signal) =>
      settle(code === null ? { kind: "killed", signal: String(signal) } : { kind: "exited", code }),
    );
  });
}

function seconds(ms: number): string {
  return (ms / 1000).toFixed(1);
}

export async function runCommitSteps(
  steps: readonly Step[],
  { ceiling, say }: { readonly ceiling: Ceiling; readonly say: (line: string) => void },
): Promise<number> {
  const started = Date.now();
  const deadline = ceiling.refuses ? started + ceiling.ms : undefined;
  const limit = `${ceiling.ms / 1000} s ceiling`;
  for (const step of steps) {
    const stepStarted = Date.now();
    const ended = await runStep(step, deadline);
    const took = `${seconds(Date.now() - stepStarted)} s`;
    if (ended.kind === "over ceiling") {
      say(
        `pre-commit: ${step.name} was still running at the ${limit}, so it was stopped and the run refused. The hook runs only checks that fit in the ${limit}: move the slow check out of scripts/pre-commit.ts or scripts/commit-rules.ts, or make it faster.${step.whenSlow === undefined ? "" : ` ${step.whenSlow}`}`,
      );
      return 1;
    }
    if (ended.kind === "not started") {
      say(`pre-commit: ${step.name} could not start: ${ended.reason}.`);
      return 1;
    }
    if (ended.kind === "killed") {
      say(`pre-commit: ${step.name} was stopped by ${ended.signal} after ${took}.`);
      return 1;
    }
    if (ended.code !== 0) {
      say(`pre-commit: ${step.name} failed with exit ${ended.code} after ${took}.`);
      return 1;
    }
    say(`pre-commit: ${step.name} passed in ${took}.`);
  }
  const took = Date.now() - started;
  say(
    took > ceiling.ms
      ? `pre-commit: passed in ${seconds(took)} s, over the ${limit}. CI runs this hook and stops it at ${ceilingSecondsInCi} s; on a busy machine going over is expected.`
      : `pre-commit: passed in ${seconds(took)} s of the ${limit}.`,
  );
  return 0;
}

if (import.meta.main) {
  process.exitCode = await runCommitSteps(commitSteps, {
    ceiling: ceilingIn(process.env),
    say: (line) => process.stderr.write(`${line}\n`),
  });
}
