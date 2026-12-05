import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { engineNames } from "#/scripts/browser-engines.mjs";
import { parseVitestJsonReport, type Observed, type Run } from "#/scripts/skill-checks.ts";

export type ExecuteCommand = (
  run: Run,
  worktreeDirectory: string,
  environment: NodeJS.ProcessEnv,
) => Observed | Promise<Observed>;

const defaultTimeoutMs = 600_000;

export function cleanEnvironment(seed?: number): NodeJS.ProcessEnv {
  const entries = Object.entries(process.env).filter(
    ([key]) =>
      !key.startsWith("GIT_") && key !== "SOLIX_PACKAGES_BUILT" && key !== "SOLIX_PROPERTY_SEED",
  );
  const env: NodeJS.ProcessEnv = Object.fromEntries(entries);
  if (seed !== undefined) {
    env.SOLIX_PROPERTY_SEED = String(seed);
  }
  return env;
}

export function gitIn(cwd: string, args: readonly string[]): string {
  const result = spawnSync("git", args, { cwd, env: cleanEnvironment(), encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed in ${cwd}: ${result.stderr || result.stdout}`);
  }
  return result.stdout;
}

function vpBinaryIn(worktreeDirectory: string): string {
  const local = join(worktreeDirectory, "node_modules/.bin/vp");
  return existsSync(local) ? local : "vp";
}

export function runCommand(
  command: string,
  args: readonly string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
  timeoutMs: number,
): Promise<{
  readonly status: number | null;
  readonly timedOut: boolean;
  readonly started: boolean;
  readonly output: string;
}> {
  return new Promise((resolvePromise) => {
    const grouped = process.platform !== "win32";
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      detached: grouped,
    });
    const killProcessTree = () => {
      if (!grouped || child.pid === undefined) {
        child.kill("SIGKILL");
        return;
      }
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        child.kill("SIGKILL");
      }
    };
    const interruptOn = (signal: NodeJS.Signals) => {
      const interrupt = () => {
        killProcessTree();
        process.kill(process.pid, signal);
      };
      process.once(signal, interrupt);
      return () => {
        process.removeListener(signal, interrupt);
      };
    };
    const removeInterrupts = (["SIGINT", "SIGTERM", "SIGHUP"] as const).map(interruptOn);
    const chunks: Buffer[] = [];
    const errors: Buffer[] = [];
    const outputLimit = 32 * 1024 * 1024;
    let outputBytes = 0;
    let outputError: Error | undefined;
    let settled = false;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killProcessTree();
    }, timeoutMs);
    const collect = (target: Buffer[], chunk: Buffer) => {
      if (outputError !== undefined) return;
      outputBytes += chunk.length;
      if (outputBytes > outputLimit) {
        outputError = new Error("Command output exceeded 32 MiB.");
        killProcessTree();
        return;
      }
      target.push(chunk);
    };
    const finish = (status: number | null, spawnError?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      for (const removeInterrupt of removeInterrupts) removeInterrupt();
      const failure = spawnError ?? outputError;
      const spawnMessage = failure === undefined ? "" : `\n${failure.message}`;
      resolvePromise({
        status: timedOut ? null : status,
        timedOut,
        started: child.pid !== undefined,
        output: `${Buffer.concat(chunks).toString("utf8")}\n${Buffer.concat(errors).toString("utf8")}${spawnMessage}`,
      });
    };
    child.stdout.on("data", (chunk: Buffer) => collect(chunks, chunk));
    child.stderr.on("data", (chunk: Buffer) => collect(errors, chunk));
    child.on("error", (error) => finish(null, error));
    child.on("close", (status) => finish(status));
  });
}

async function runE2eWithBuild(
  vp: string,
  run: Extract<Run, { readonly tool: "e2e" }>,
  worktreeDirectory: string,
  env: NodeJS.ProcessEnv,
  timeoutMs: number,
): Promise<Observed> {
  const build = await runCommand(vp, ["run", "build:packages"], worktreeDirectory, env, timeoutMs);
  if (build.timedOut || build.status !== 0) {
    return {
      exit: build.status,
      timedOut: build.timedOut,
      diagnosticRun: true,
      infrastructureFailure: !build.started || build.status !== null,
      output: build.output,
      tests: [],
    };
  }
  const args = ["run", "e2e", "run"];
  if (run.config !== undefined) args.push("--config", run.config);
  args.push(...run.files);
  if (run.target !== undefined) args.push("--target", run.target);
  if (run.grep !== undefined) args.push("--grep", run.grep);
  const { status, timedOut, started, output } = await runCommand(
    vp,
    args,
    worktreeDirectory,
    env,
    timeoutMs,
  );
  return {
    exit: status,
    timedOut,
    diagnosticRun: true,
    infrastructureFailure: !started || (status !== null && status !== 0 && status !== 1),
    output,
    tests: [],
  };
}

export async function defaultExecute(
  run: Run,
  worktreeDirectory: string,
  env: NodeJS.ProcessEnv,
): Promise<Observed> {
  const timeoutMs = run.timeoutMs ?? defaultTimeoutMs;
  const vp = vpBinaryIn(worktreeDirectory);
  if (run.tool === "check") {
    const { status, timedOut, started, output } = await runCommand(
      vp,
      ["check", "--deny-warnings"],
      worktreeDirectory,
      env,
      timeoutMs,
    );
    return {
      exit: status,
      timedOut,
      diagnosticRun: true,
      infrastructureFailure: !started,
      output,
      tests: [],
    };
  }
  if (run.tool === "tla-ts") {
    const { status, timedOut, started, output } = await runCommand(
      vp,
      ["exec", "tla-ts", "-noGenerateSpecTE", run.model],
      worktreeDirectory,
      env,
      timeoutMs,
    );
    return {
      exit: status,
      timedOut,
      diagnosticRun: true,
      infrastructureFailure: !started,
      output,
      tests: [],
    };
  }
  if (run.tool === "e2e") {
    return runE2eWithBuild(vp, run, worktreeDirectory, env, timeoutMs);
  }
  const reportDirectory = mkdtempSync(join(tmpdir(), "solix-skill-report-"));
  const reportFile = join(reportDirectory, "vitest.json");
  try {
    const args = ["test", "run", "--reporter=json", `--outputFile=${reportFile}`];
    for (const project of run.projects ?? []) args.push("--project", project);
    if (run.testNamePattern !== undefined) args.push("--testNamePattern", run.testNamePattern);
    if (run.passWithNoTests) args.push("--passWithNoTests");
    args.push(...run.files);
    const { status, timedOut, started, output } = await runCommand(
      vp,
      args,
      worktreeDirectory,
      env,
      timeoutMs,
    );
    const tests =
      !timedOut && existsSync(reportFile)
        ? parseVitestJsonReport(readFileSync(reportFile, "utf8"), worktreeDirectory)
        : [];
    return { exit: status, timedOut, infrastructureFailure: !started, output, tests };
  } finally {
    rmSync(reportDirectory, { recursive: true, force: true });
  }
}

export function resetWorktree(worktreeDirectory: string): void {
  gitIn(worktreeDirectory, ["reset", "--hard", "HEAD"]);
  gitIn(worktreeDirectory, ["clean", "-fdx", "-e", "node_modules"]);
}

export function installIfNeeded(worktreeDirectory: string): number {
  if (!existsSync(join(worktreeDirectory, "pnpm-lock.yaml"))) return 0;
  const started = Date.now();
  const result = spawnSync("pnpm", ["install", "--prefer-offline", "--frozen-lockfile"], {
    cwd: worktreeDirectory,
    env: cleanEnvironment(),
    encoding: "utf8",
    timeout: 120_000,
  });
  if (result.status !== 0) {
    throw new Error(`pnpm install failed in worktree: ${result.stderr || result.stdout}`);
  }
  return Date.now() - started;
}

export function installBrowsersIn(worktreeDirectory: string): void {
  const result = spawnSync(
    vpBinaryIn(worktreeDirectory),
    ["exec", "playwright", "install", ...engineNames],
    { cwd: worktreeDirectory, env: cleanEnvironment(), encoding: "utf8", timeout: 300_000 },
  );
  if (result.status !== 0) {
    throw new Error(`playwright install failed in worktree: ${result.stderr || result.stdout}`);
  }
}

export function removeWorktree(repoRoot: string, worktreeDirectory: string): void {
  spawnSync("git", ["worktree", "remove", "--force", worktreeDirectory], {
    cwd: repoRoot,
    env: cleanEnvironment(),
  });
}
