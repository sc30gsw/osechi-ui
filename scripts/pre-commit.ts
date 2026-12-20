import { spawn } from "node:child_process";
import { join } from "node:path";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";

export const ceilingSeconds = 30;

export type Step = {
  readonly name: string;
  readonly command: string;
  readonly args: readonly string[];
};

type Ended =
  | { readonly kind: "exited"; readonly code: number }
  | { readonly kind: "killed"; readonly signal: string }
  | { readonly kind: "over ceiling" };

export const commitSteps: readonly Step[] = [
  {
    name: "vp check --deny-warnings",
    command: installedVp,
    args: ["check", "--deny-warnings"],
  },
  {
    name: "rules tests",
    command: process.execPath,
    args: [join(repositoryRoot, "scripts/commit-rules.ts")],
  },
];

const forwardedSignals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

function stopGroup(pid: number | undefined, signal: NodeJS.Signals): void {
  if (pid === undefined) return;
  try {
    process.kill(-pid, signal);
  } catch {
    return;
  }
}

function runStep(step: Step, deadline: number): Promise<Ended> {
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
    const timer = setTimeout(
      () => {
        stopGroup(child.pid, "SIGKILL");
        settle({ kind: "over ceiling" });
      },
      Math.max(0, deadline - Date.now()),
    );
    child.on("error", () => settle({ kind: "exited", code: 127 }));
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
  { ceilingMs, say }: { readonly ceilingMs: number; readonly say: (line: string) => void },
): Promise<number> {
  const started = Date.now();
  const deadline = started + ceilingMs;
  const ceiling = `${ceilingMs / 1000} s ceiling`;
  for (const step of steps) {
    const stepStarted = Date.now();
    const ended = await runStep(step, deadline);
    const took = `${seconds(Date.now() - stepStarted)} s`;
    if (ended.kind === "over ceiling") {
      say(
        `pre-commit: ${step.name} was still running at the ${ceiling}, so it was stopped and the commit refused. The hook runs only checks that fit in ${ceiling} (Q379): move the slow check out of scripts/pre-commit.ts or scripts/commit-rules.ts, or make it faster.`,
      );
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
  say(`pre-commit: passed in ${seconds(Date.now() - started)} s of the ${ceiling}.`);
  return 0;
}

if (import.meta.main) {
  process.exitCode = await runCommitSteps(commitSteps, {
    ceilingMs: ceilingSeconds * 1000,
    say: (line) => process.stderr.write(`${line}\n`),
  });
}
