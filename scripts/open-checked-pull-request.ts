import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { unaskedReceiptsNote } from "#/scripts/branch-receipts.ts";
import { git } from "#/scripts/git.ts";
import { baseNamed, fetchBase, mainRef } from "#/scripts/pull-request-check/base.ts";
import {
  type Forge,
  github,
  keepBodyOnGithub,
  minutesSpentUntil,
  runOnSource,
  source,
} from "#/scripts/pull-request-check/forge.ts";
import { composeBody } from "#/scripts/pull-request-body.ts";
import { staleReviewProblems } from "#/scripts/pull-request-text.ts";
import { recordedReviewLines, recordedReviews } from "#/scripts/review-record.ts";
import { ownChangesBetween } from "#/scripts/pull-request-check/own-changes.ts";
import { keptFor } from "#/scripts/pull-request-check/kept.ts";
import type { PullRequestRecord } from "#/scripts/pull-request-check/record.ts";
import { summaryProblems, uploadSummary } from "#/scripts/upload-summary.ts";

class Refusal extends Error {}

type Text = {
  readonly title: string;
  readonly body: string;
  readonly summary: string | undefined;
};
type Opening = Text & { readonly branch: string; readonly base: string };
type Asked = { readonly forge: Forge; readonly base: string | undefined; readonly text?: Text };

const usage =
  "usage: open-checked-pull-request.ts [--title <title> --body <folder> --summary <file>] [--base <branch>] [--on source|github]";
const forges: ReadonlyMap<string, Forge> = new Map([
  ["source", source],
  ["github", github],
]);
const cwd = process.cwd();

function run(refusal: string, command: string, args: readonly string[]): void {
  if (spawnSync(command, args, { cwd, stdio: "inherit" }).status !== 0) throw new Refusal(refusal);
}

async function askedIn(args: string[]): Promise<Asked> {
  const {
    title,
    body: folder,
    summary: summaryFile,
    base,
    on,
  } = parseArgs({
    args,
    options: {
      title: { type: "string" },
      body: { type: "string" },
      summary: { type: "string" },
      base: { type: "string" },
      on: { type: "string", default: "source" },
    },
  }).values;
  const forge = forges.get(on);
  if (forge === undefined || (title === undefined) !== (folder === undefined))
    throw new Refusal(usage);
  if (title === undefined || folder === undefined) return { forge, base };
  if (statSync(folder, { throwIfNoEntry: false })?.isDirectory() !== true)
    throw new Refusal(`${folder} is not a folder. Give --body the folder that holds the parts.`);
  const summary = summaryFile === undefined ? undefined : readFileSync(summaryFile, "utf8");
  if (forge === source && summary === undefined) throw new Refusal(usage);
  const problems = summary === undefined ? [] : summaryProblems(summary);
  if (problems.length > 0) throw new Refusal(`The summary: ${problems.join("\n")}`);
  const { body, problems: writing } = await composeBody(title, folder, recordedReviewLines(cwd));
  if (writing.length > 0) throw new Refusal(writing.join("\n"));
  return { forge, base, text: { title, body, summary } };
}

function branchHere(): string {
  const branch = git(["branch", "--show-current"], { cwd }).trim();
  if (branch === "") throw new Refusal("Check out the branch of the pull request first.");
  return branch;
}

function refuseStaleReviews(name: string, remote: string): void {
  const base = baseNamed(name, remote);
  fetchBase(cwd, base);
  const changes = ownChangesBetween(base.ref, "HEAD");
  if (changes === undefined) throw new Refusal(`git cannot compare ${base.ref} with this branch.`);
  const stale = staleReviewProblems(recordedReviews(cwd), changes);
  if (stale.length > 0)
    throw new Refusal(`No check ran, and nothing was pushed or opened.\n${stale.join("\n")}`);
}

function passedRecord(base: string, branch: string, remote: string): PullRequestRecord {
  const checked = { head: git(["rev-parse", "HEAD"], { cwd }).trim(), base };
  const before = keptFor(cwd, checked);
  if (before !== undefined) {
    process.stdout.write(`${checked.head.slice(0, 9)} passed against ${base} before.\n`);
    return before;
  }
  run(
    `The push would fail, as the lines above say, so no check ran. If ${branch} moved on ${remote}, fetch it, merge it with git merge -m, and run this again.`,
    "git",
    ["push", "--dry-run", remote, `HEAD:refs/heads/${branch}`],
  );
  const related = [
    "ci",
    "run",
    "pull-request",
    "related",
    "--input",
    `base=${base}`,
    "--input",
    `remote=${remote}`,
  ];
  run("The related checks failed, so nothing was pushed or opened.", "src", related);
  const record = keptFor(cwd, checked);
  if (record === undefined)
    throw new Refusal("The checks left no record of this commit. Run this again.");
  return record;
}

function sendSummary(branch: string, summary: string): void {
  try {
    process.stdout.write(`Summary: ${uploadSummary(branch, summary)}\n`);
  } catch (error) {
    process.stderr.write(`SUMMARY NOT UPLOADED. ${String(error)}\n`);
  }
}

function startOnce(record: PullRequestRecord, branch: string): void {
  const before = runOnSource(cwd, record, branch);
  if (before === undefined) {
    const until = minutesSpentUntil(cwd);
    if (until !== undefined) {
      process.stdout.write(
        `Source has no CI minutes left until ${until}, so no run started. The checks here passed. Run this again after that day for the run on Source.\n`,
      );
      return;
    }
    const input = `record=${JSON.stringify(record)}`;
    const start = ["ci", "start", "pull-request", "--ref", branch, "-f", input];
    run("The run on Source did not start.", "src", start);
    return;
  }
  process.stdout.write(
    `Source ran this commit already: ${before}. To repeat a failed job, run src ci rerun ${before} --job check.\n`,
  );
}

async function refuseChangedBody(branch: string, bodyFile: string): Promise<void> {
  try {
    await keepBodyOnGithub(cwd, branch, bodyFile);
  } catch (error) {
    throw new Refusal(
      `The pull request is open, but its body on GitHub may not be the one written. ${String(error)}\nWrite the body with scripts/write-pull-request-body.ts, send it as the skill open-pull-request says, and read it back.`,
    );
  }
}

async function open(forge: Forge, { body, ...opening }: Opening): Promise<void> {
  const folder = mkdtempSync(join(tmpdir(), "osechi-body-"));
  try {
    const bodyFile = join(folder, "body.md");
    writeFileSync(bodyFile, body);
    const [command, ...args] = forge.create(cwd, { ...opening, bodyFile });
    run("The pull request did not open.", command, args);
    if (forge === github) await refuseChangedBody(opening.branch, bodyFile);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

async function checkAndOpen({ forge, base: wanted, text }: Asked): Promise<void> {
  const branch = branchHere();
  const opened = forge.openOn(cwd, branch);
  if (opened === undefined && text === undefined)
    throw new Refusal(`No pull request is open for ${branch}.\n${usage}`);
  const base = opened?.base ?? wanted ?? "main";
  if (wanted !== undefined && wanted !== base)
    throw new Refusal(`The open pull request goes into ${base}, not ${wanted}.`);
  refuseStaleReviews(base, forge.remote);
  const note = base === "main" ? unaskedReceiptsNote(branch, mainRef) : undefined;
  if (note !== undefined) process.stderr.write(`${note}\n`);
  const record = passedRecord(base, branch, forge.remote);
  run("The push failed.", "git", ["push", forge.remote, `${record.head}:refs/heads/${branch}`]);
  if (opened !== undefined && text !== undefined)
    process.stdout.write(
      "The pull request was open already, so its title and body stay as they are. Read the body back.\n",
    );
  if (opened === undefined && text !== undefined) {
    if (text.summary !== undefined) sendSummary(branch, text.summary);
    await open(forge, { branch, base, ...text });
  }
  if (forge === source) startOnce(record, branch);
}

try {
  await checkAndOpen(await askedIn(process.argv.slice(2)));
} catch (error) {
  if (!(error instanceof Refusal)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
