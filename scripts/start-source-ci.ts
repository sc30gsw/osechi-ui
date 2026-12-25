import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { git } from "#/scripts/git.ts";

const usage = "usage: start-source-ci.ts <branch> <base branch>, from a checkout of the repository";
const remote = "source";
const defaultBranch = "main";
const minutesKept = 500;
const jobsBeforeTheRun = ["static", "fixes"];

function refuse(reason: string, status = 1): never {
  console.error(reason);
  process.exit(status);
}

function src(args: readonly string[], cwd?: string) {
  const {
    PLAYWRIGHT_BROWSERS_PATH: _browsers,
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: _skipped,
    ...env
  } = process.env;
  return spawnSync("src", args, { cwd, env, stdio: "inherit" }).status === 0;
}

function freeMinutesLeft(): number {
  const { stdout } = spawnSync("src", ["billing", "view", "--json", "publicCi"], {
    encoding: "utf8",
  });
  const { publicCi }: { publicCi: { usedMilli: number; freeMilli: number } } = JSON.parse(stdout);
  return (publicCi.freeMilli - publicCi.usedMilli) / 1000;
}

function pushedHead(branch: string): string | undefined {
  return git(["ls-remote", remote, `refs/heads/${branch}`]).split("\t")[0] || undefined;
}

function firstFailedJob(ofBranch: string, against: string): string | undefined {
  const parent = mkdtempSync(join(tmpdir(), "source-ci-"));
  const checkout = join(parent, "checkout");
  try {
    const url = git(["remote", "get-url", remote]).trim();
    git(["clone", "--quiet", "--branch", ofBranch, url, checkout]);
    return jobsBeforeTheRun.find(
      (job) => !src(["ci", "run", "ci", job, "--input", `base=${against}`], checkout),
    );
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

const [branch, base, ...others] = process.argv.slice(2);
if (!branch || !base || others.length > 0) refuse(usage, 2);
if (base === defaultBranch) {
  refuse(`GitHub's CI checks a pull request into ${defaultBranch}. Start nothing on Source.`);
}
const head = pushedHead(branch);
if (head === undefined) refuse(`${branch} is not on ${remote}. Push it first.`);
const left = freeMinutesLeft();
if (!(left >= minutesKept)) {
  refuse(`${left} free minutes are left, under the ${minutesKept} to keep. Use GitHub.`);
}

const failed = firstFailedJob(branch, base);
if (failed !== undefined) {
  refuse(`${failed} failed here at ${head}, so CI on Source did not start. Fix it and push.`);
}
if (pushedHead(branch) !== head) refuse(`${branch} moved while the jobs ran. Start again.`);
process.exitCode = src(["ci", "start", "ci", "--ref", branch, "-f", `base=${base}`]) ? 0 : 1;
