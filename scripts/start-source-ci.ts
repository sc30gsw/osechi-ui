import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { git } from "#/scripts/git.ts";

const usage = "usage: start-source-ci.ts <branch> <base branch>, from a checkout of the repository";
const remote = "source";
const minutesOfFiveRuns = 50;
const workflow = "merge";
const job = "checks";

type Minutes = {
  publicCi: { usedMilli: number; freeMilli: number };
  left: { ciMilli: number };
};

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

function minutesLeft(): number {
  const { stdout } = spawnSync("src", ["billing", "view", "--json", "publicCi,left"], {
    encoding: "utf8",
  });
  const { publicCi, left }: Minutes = JSON.parse(stdout);
  return (Math.max(0, publicCi.freeMilli - publicCi.usedMilli) + left.ciMilli) / 1000;
}

function pushedHead(branch: string): string | undefined {
  return git(["ls-remote", remote, `refs/heads/${branch}`]).split("\t")[0] || undefined;
}

function passesHere(ofBranch: string, against: string): boolean {
  const parent = mkdtempSync(join(tmpdir(), "source-ci-"));
  const checkout = join(parent, "checkout");
  try {
    const url = git(["remote", "get-url", remote]).trim();
    git(["clone", "--quiet", "--branch", ofBranch, url, checkout]);
    return src(["ci", "run", workflow, job, "--input", `base=${against}`], checkout);
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

const [branch, base, ...others] = process.argv.slice(2);
if (!branch || !base || others.length > 0) refuse(usage, 2);
const head = pushedHead(branch);
if (head === undefined) refuse(`${branch} is not on ${remote}. Push it first.`);
const left = minutesLeft();
if (!(left >= minutesOfFiveRuns)) {
  refuse(
    `${left} minutes are left, under the ${minutesOfFiveRuns} that five runs at once take. Check it on GitHub.`,
  );
}

if (!passesHere(branch, base)) {
  refuse(`The checks failed here at ${head}, so CI on Source did not start. Fix it and push.`);
}
if (pushedHead(branch) !== head) refuse(`${branch} moved while the checks ran. Start again.`);
process.exitCode = src(["ci", "start", workflow, "--ref", branch, "-f", `base=${base}`]) ? 0 : 1;
