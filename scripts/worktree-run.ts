import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, posix } from "node:path";
import { engineNames } from "#/scripts/browser-engines.ts";
import { observedTestsOfE2eReport } from "#/scripts/e2e-report.ts";
import { git, gitRun } from "#/scripts/git.ts";
import { pinnedPnpmOf } from "#/scripts/package-manager.ts";
import { cachedBuildArguments, inTheCacheKey, removeBuildOutputs } from "#/scripts/cached-build.ts";
import { observedTestsVariable, parseObservedTests } from "#/scripts/observed-tests-reporter.ts";
import {
  environmentJudging,
  playedStoriesVariable,
  unreachedComponentsVariable,
} from "#/scripts/repository.ts";
import type { Observed, Run, RunEnd } from "#/scripts/skill-checks.ts";
import { narrowedProjects, testFilesOf, type ProjectScope } from "#/scripts/vitest-projects.ts";

export type ExecuteCommand = (
  run: Run,
  worktreeDirectory: string,
  environment: NodeJS.ProcessEnv,
) => Observed | Promise<Observed>;

const defaultTimeoutMs = 600_000;
const observedTestsReporter = join(import.meta.dirname, "observed-tests-reporter.ts");
export const playgroundWorkers = 2;
const e2eOutput = join(".e2e", "skill-check");

const variablesOfTheCaller: ReadonlySet<string> = new Set([
  "OSECHI_PACKAGES_BUILT",
  "OSECHI_PROPERTY_RUNS",
  "OSECHI_PROPERTY_SEED",
  unreachedComponentsVariable,
  playedStoriesVariable,
]);

export function cleanEnvironment(seed?: number): NodeJS.ProcessEnv {
  const entries = Object.entries(process.env).filter(
    ([key]) => !key.startsWith("GIT_") && !variablesOfTheCaller.has(key),
  );
  const env: NodeJS.ProcessEnv = Object.fromEntries(entries);
  if (seed !== undefined) {
    env.OSECHI_PROPERTY_SEED = String(seed);
  }
  return env;
}

const vpVersionAnswer = /^vp v(\S+)/m;
const pnpmUserAgent = /^pnpm\/(\S+)/;

function manifestOf(path: string): unknown {
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
}

function stringField(value: unknown, key: string): string | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const field = Reflect.get(value, key);
  return typeof field === "string" ? field : undefined;
}

function installedVitePlusVersion(worktreeDirectory: string): string | undefined {
  return stringField(
    manifestOf(join(worktreeDirectory, "node_modules/vite-plus/package.json")),
    "version",
  );
}

function packageManagerPin(worktreeDirectory: string): string | undefined {
  return pinnedPnpmOf(
    stringField(manifestOf(join(worktreeDirectory, "package.json")), "packageManager"),
  );
}

function vpReleaseOf(answer: string): string | undefined {
  return vpVersionAnswer.exec(answer)?.[1];
}

function vpBinaryIn(worktreeDirectory: string): string {
  const local = join(worktreeDirectory, "node_modules/.bin/vp");
  if (existsSync(local)) return local;
  if (existsSync(join(worktreeDirectory, "pnpm-lock.yaml"))) {
    throw new Error(
      `${worktreeDirectory} has pnpm-lock.yaml but no node_modules/.bin/vp. Run \`pnpm install --frozen-lockfile\` in that tree so the check can run the vp the commit pins.`,
    );
  }
  return "vp";
}

function assertVpMatchesInstall(
  worktreeDirectory: string,
  vp: string,
  env: NodeJS.ProcessEnv,
): void {
  const installed = installedVitePlusVersion(worktreeDirectory);
  if (installed === undefined) return;
  const result = spawnSync(vp, ["--version"], {
    cwd: worktreeDirectory,
    env,
    encoding: "utf8",
  });
  const found = vpReleaseOf(`${result.stdout}\n${result.stderr}`);
  if (found !== installed) {
    const answered =
      found === undefined ? JSON.stringify((result.stdout || result.stderr).trim()) : `vp ${found}`;
    throw new Error(
      `${vp} --version answered ${answered}, but ${worktreeDirectory} installs vite-plus ${installed}.`,
    );
  }
}

function pnpmAnswering(environment: NodeJS.ProcessEnv, cwd: string): string | undefined {
  const result = spawnSync("pnpm", ["config", "list", "--json"], {
    cwd,
    env: environment,
    encoding: "utf8",
  });
  if (result.status !== 0) return undefined;
  try {
    const parsed: unknown = JSON.parse(result.stdout);
    const agent = stringField(parsed, "userAgent") ?? stringField(parsed, "user-agent");
    return agent === undefined ? undefined : pnpmUserAgent.exec(agent)?.[1];
  } catch {
    return undefined;
  }
}

function directoryOfPinnedPnpm(version: string, environment: NodeJS.ProcessEnv): string {
  const prefix = join(tmpdir(), "osechi-pnpm", version);
  const binary = join(prefix, "bin", process.platform === "win32" ? "pnpm.cmd" : "pnpm");
  if (!existsSync(binary)) {
    const installed = spawnSync(
      "npm",
      ["install", "-g", "--prefix", prefix, "--allow-scripts=pnpm", `pnpm@${version}`],
      { env: environment, encoding: "utf8", timeout: 120_000 },
    );
    if (installed.status !== 0 || !existsSync(binary)) {
      throw new Error(
        `npm install of pnpm@${version} failed: ${installed.stderr || installed.stdout}`,
      );
    }
  }
  return join(prefix, "bin");
}

function environmentWithPinnedPnpm(
  environment: NodeJS.ProcessEnv,
  worktreeDirectory: string,
): NodeJS.ProcessEnv {
  const pin = packageManagerPin(worktreeDirectory);
  if (pin === undefined) return environment;
  const answering = pnpmAnswering(environment, worktreeDirectory);
  if (answering === undefined) {
    throw new Error(
      `pnpm config list --json in ${worktreeDirectory} did not name a pnpm version, but package.json pins pnpm@${pin}.`,
    );
  }
  if (answering === pin) return environment;
  const pinned = directoryOfPinnedPnpm(pin, environment);
  return {
    ...environment,
    PATH: [pinned, environment.PATH].filter(Boolean).join(delimiter),
  };
}

export function withTheTreesOwnBin(
  environment: NodeJS.ProcessEnv,
  worktreeDirectory: string,
): NodeJS.ProcessEnv {
  const withPnpm = environmentWithPinnedPnpm(environment, worktreeDirectory);
  const own = join(worktreeDirectory, "node_modules/.bin");
  const env = {
    ...withPnpm,
    PATH: [own, withPnpm.PATH].filter(Boolean).join(delimiter),
  };
  if (existsSync(join(worktreeDirectory, "pnpm-lock.yaml"))) {
    assertVpMatchesInstall(worktreeDirectory, vpBinaryIn(worktreeDirectory), env);
  }
  return env;
}

export function gitIn(cwd: string, args: readonly string[]): string {
  return git(args, { cwd, env: cleanEnvironment() });
}

export function runCommand(
  command: string,
  args: readonly string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
  timeoutMs: number,
): Promise<{ readonly end: RunEnd; readonly output: string }> {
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
    const endOf = (status: number | null): RunEnd => {
      if (timedOut) return { kind: "timedOut" };
      if (child.pid === undefined) return { kind: "infrastructureFailed" };
      return status === null ? { kind: "killed" } : { kind: "exited", code: status };
    };
    const finish = (status: number | null, spawnError?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      for (const removeInterrupt of removeInterrupts) removeInterrupt();
      const failure = spawnError ?? outputError;
      const spawnMessage = failure === undefined ? "" : `\n${failure.message}`;
      resolvePromise({
        end: endOf(status),
        output: `${Buffer.concat(chunks).toString("utf8")}\n${Buffer.concat(errors).toString("utf8")}${spawnMessage}`,
      });
    };
    child.stdout.on("data", (chunk: Buffer) => collect(chunks, chunk));
    child.stderr.on("data", (chunk: Buffer) => collect(errors, chunk));
    child.on("error", (error) => finish(null, error));
    child.on("close", (status) => finish(status));
  });
}

const infrastructureFailed: RunEnd = { kind: "infrastructureFailed" };

async function runE2eWithBuild(
  vp: string,
  run: Extract<Run, { readonly tool: "e2e" }>,
  worktreeDirectory: string,
  env: NodeJS.ProcessEnv,
  timeoutMs: number,
): Promise<Observed> {
  removeBuildOutputs(worktreeDirectory);
  const build = await runCommand(
    vp,
    cachedBuildArguments,
    worktreeDirectory,
    inTheCacheKey(env),
    timeoutMs,
  );
  if (build.end.kind !== "exited" || build.end.code !== 0) {
    return {
      end: build.end.kind === "exited" ? infrastructureFailed : build.end,
      diagnosticRun: true,
      output: build.output,
      tests: [],
    };
  }
  const projectDirectory = posix.dirname(run.config ?? "e2e.config.ts");
  const output = join(worktreeDirectory, projectDirectory, e2eOutput);
  const args = ["run", "e2e", "run", "--output", output];
  if (run.config === undefined) args.push("--workers", String(playgroundWorkers));
  else args.push("--config", run.config);
  args.push(...run.files);
  if (run.target !== undefined) args.push("--target", run.target);
  if (run.grep !== undefined) args.push("--grep", run.grep);
  const ran = await runCommand(vp, args, worktreeDirectory, env, timeoutMs);
  const exitedOutsideTheTests =
    ran.end.kind === "exited" && ran.end.code !== 0 && ran.end.code !== 1;
  const report = join(output, "report.json");
  return {
    end: exitedOutsideTheTests ? infrastructureFailed : ran.end,
    output: ran.output,
    tests: existsSync(report)
      ? observedTestsOfE2eReport(readFileSync(report, "utf8"), projectDirectory)
      : [],
  };
}

export function projectScopesIn(worktreeDirectory: string): ProjectScope[] | undefined {
  const read = spawnSync(process.execPath, ["scripts/vitest-project-scopes.ts"], {
    cwd: worktreeDirectory,
    env: cleanEnvironment(),
    encoding: "utf8",
    timeout: 60_000,
  });
  return read.status === 0 ? (JSON.parse(read.stdout) as ProjectScope[]) : undefined;
}

export function projectsOfVitestRun(
  files: readonly string[],
  worktreeDirectory: string,
  scopes: readonly ProjectScope[] | undefined = projectScopesIn(worktreeDirectory),
): string[] | undefined {
  if (scopes === undefined) return undefined;
  return narrowedProjects({
    files,
    scopes,
    testFilesOf,
    textOf: (scope, file) => readFileSync(join(scope.root, file), "utf8"),
  });
}

export function withNarrowedProjects(run: Run, worktreeDirectory: string): Run {
  if (run.tool !== "vitest" || run.projects !== undefined) return run;
  const projects = projectsOfVitestRun(run.files, worktreeDirectory);
  return projects === undefined ? run : { ...run, projects };
}

export async function defaultExecute(
  run: Run,
  worktreeDirectory: string,
  env: NodeJS.ProcessEnv,
): Promise<Observed> {
  const timeoutMs = run.timeoutMs ?? defaultTimeoutMs;
  const vp = vpBinaryIn(worktreeDirectory);
  if (run.tool === "check") {
    const { end, output } = await runCommand(
      vp,
      ["check", "--deny-warnings"],
      worktreeDirectory,
      env,
      timeoutMs,
    );
    return { end, diagnosticRun: true, output, tests: [] };
  }
  if (run.tool === "tlc") {
    const { end, output } = await runCommand(
      vp,
      ["exec", "node", "scripts/check-model.ts", run.model],
      worktreeDirectory,
      env,
      timeoutMs,
    );
    return { end, diagnosticRun: true, output, tests: [] };
  }
  if (run.tool === "e2e") {
    return runE2eWithBuild(vp, run, worktreeDirectory, env, timeoutMs);
  }
  const reportDirectory = mkdtempSync(join(tmpdir(), "osechi-skill-report-"));
  const reportFile = join(reportDirectory, "observed-tests.json");
  try {
    const args = ["test", "run", `--reporter=${observedTestsReporter}`];
    for (const project of run.projects ?? []) args.push("--project", project);
    if (run.testNamePattern !== undefined) args.push("--testNamePattern", run.testNamePattern);
    if (run.passWithNoTests) args.push("--passWithNoTests");
    if (run.stopsAtTheFirstFailure) args.push("--bail=1");
    args.push(...run.files);
    const { end, output } = await runCommand(
      vp,
      args,
      worktreeDirectory,
      { ...env, ...environmentJudging(run), [observedTestsVariable]: reportFile },
      timeoutMs,
    );
    const tests =
      end.kind !== "timedOut" && existsSync(reportFile)
        ? parseObservedTests(readFileSync(reportFile, "utf8"))
        : [];
    return { end, output, tests };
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
    env: environmentWithPinnedPnpm(cleanEnvironment(), worktreeDirectory),
    encoding: "utf8",
    timeout: 120_000,
  });
  if (result.status !== 0) {
    throw new Error(`pnpm install failed in worktree: ${result.stderr || result.stdout}`);
  }
  return Date.now() - started;
}

export function seedTaskCache(sourceDirectory: string, worktreeDirectory: string): void {
  const shared = join(sourceDirectory, "node_modules", ".vite", "task-cache");
  if (!existsSync(shared) || !existsSync(join(worktreeDirectory, "node_modules"))) return;
  const own = join(worktreeDirectory, "node_modules", ".vite", "task-cache");
  rmSync(own, { recursive: true, force: true });
  cpSync(shared, own, { recursive: true });
}

function execIn(
  worktreeDirectory: string,
  { args, timeout, failure }: { args: readonly string[]; timeout: number; failure: string },
): void {
  const result = spawnSync(vpBinaryIn(worktreeDirectory), ["exec", ...args], {
    cwd: worktreeDirectory,
    env: withTheTreesOwnBin(cleanEnvironment(), worktreeDirectory),
    encoding: "utf8",
    timeout,
  });
  if (result.status !== 0) {
    throw new Error(
      `${failure} in worktree: ${result.error?.message ?? (result.stderr || result.stdout)}`,
    );
  }
}

export function installBrowsersIn(worktreeDirectory: string): void {
  execIn(worktreeDirectory, {
    args: ["playwright", "install", ...engineNames],
    timeout: 300_000,
    failure: "playwright install failed",
  });
}

export function drawFirstFrameIn(worktreeDirectory: string): void {
  try {
    execIn(worktreeDirectory, {
      args: ["node", join(import.meta.dirname, "draw-first-frame.ts")],
      timeout: 60_000,
      failure: "WebKit drew no frame",
    });
  } catch (error) {
    console.warn(`${String(error)}\nA test that needs WebKit can fail for the same reason.`);
  }
}

export function removeWorktree(repoRoot: string, worktreeDirectory: string): void {
  gitRun(["worktree", "remove", "--force", worktreeDirectory], {
    cwd: repoRoot,
    env: cleanEnvironment(),
  });
}
