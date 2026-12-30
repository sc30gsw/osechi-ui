import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { tmpdir } from "node:os";
import { sharedSkills } from "#/scripts/agent-kit.ts";
import { gitRun } from "#/scripts/git.ts";
import { mainRef } from "#/scripts/pull-request-check/base.ts";
import { type OwnChanges, ownChangesBetween } from "#/scripts/pull-request-check/own-changes.ts";
import {
  featureMapIndex,
  pathsReachingTheMap,
  verificationSkillKind,
} from "#/scripts/verification-skills.ts";
import { partsAddedSince } from "#/scripts/pull-request-check/added-parts.ts";
import {
  type AppSkill,
  type PullRequestChanges,
  evidenceProblems,
} from "#/scripts/pull-request-text.ts";

const privateTermsCheck = join(import.meta.dirname, "check-private-terms.mjs");
const privateTermsVariable = "OSECHI_PRIVATE_TERMS";
const usage =
  "usage: check-pull-request-text.ts --file <title on line 1, a blank line 2, the body from line 3> --base <base branch>";

type PullRequest = {
  title: string;
  body: string;
  baseBranch: string;
  head: string | undefined;
};
type Reading = { pullRequest: PullRequest; problems: string[] };

function commitOf(revision: string): string | undefined {
  return (
    gitRun(["rev-parse", "--verify", "--quiet", `${revision}^{commit}`]).stdout.trim() || undefined
  );
}

function readFile(file: string, baseBranch: string): Reading {
  const [title = "", second = "", ...body] = readFileSync(file, "utf8")
    .replaceAll("\r\n", "\n")
    .split("\n");
  const head = commitOf("HEAD");
  return {
    pullRequest: { title, body: body.join("\n"), baseBranch, head },
    problems:
      second.trim() === ""
        ? []
        : [
            `${file}: line 2 is "${second}". Leave it blank, with the title on line 1 and the body from line 3.`,
          ],
  };
}

function appSkills(): AppSkill[] {
  if (!existsSync(sharedSkills)) return [];
  return readdirSync(sharedSkills)
    .filter((skill) => verificationSkillKind(join(sharedSkills, skill)) === "app")
    .sort()
    .map((skill) => ({
      skill,
      paths: pathsReachingTheMap(readFileSync(join(sharedSkills, skill, featureMapIndex), "utf8")),
    }));
}

const caseImagesRule = "scripts/pull-request-cases.ts";
const partImagesRule = "scripts/pull-request-parts.ts";

function branchStartedWithRule(rule: string, { commits }: OwnChanges): boolean {
  const own = new Set(commits.map(({ sha }) => sha));
  return commits
    .filter(({ parents }) => !parents.some((parent) => own.has(parent)))
    .every(({ sha }) => gitRun(["cat-file", "-e", `${sha}:${rule}`]).status === 0);
}

type ChangesReading = { changes: PullRequestChanges } | { cannotRead: string };

function cannotRead(why: string, remedy?: string): ChangesReading {
  return {
    cannotRead: `${why}, so the changes cannot be read.${remedy === undefined ? "" : ` ${remedy}`}`,
  };
}

function changesOf({ baseBranch, head }: PullRequest): ChangesReading {
  if (head === undefined) return cannotRead("There is no head commit to read");
  const remote = `refs/remotes/origin/${baseBranch}`;
  const base = commitOf(remote);
  if (base === undefined) {
    return cannotRead(
      `The base branch "${baseBranch}" has no ${remote} in this clone`,
      "Fetch it, or check out the whole history with fetch-depth: 0.",
    );
  }
  if (commitOf(mainRef) === undefined)
    return cannotRead(`This clone has no ${mainRef}`, "Fetch it.");
  const own = ownChangesBetween(base, head);
  if (own === undefined) return cannotRead(`git cannot compare ${remote} with ${head}`);
  const owesPartImages = branchStartedWithRule(partImagesRule, own);
  if (owesPartImages && gitRun(["diff", "--quiet", head, "--", ":/packages"]).status !== 0) {
    return cannotRead(`The files under packages are not those of ${head}`, "Commit them.");
  }
  return {
    changes: {
      ...own,
      appSkills: appSkills(),
      owesCaseImages: branchStartedWithRule(caseImagesRule, own),
      addedParts: owesPartImages ? partsAddedSince([base, mainRef], head, own.files) : [],
    },
  };
}

function privateTermProblems({ title, body }: PullRequest): string[] {
  if ((process.env[privateTermsVariable] ?? "").trim() === "") {
    console.log(
      `The private terms were not checked: ${privateTermsVariable} is not set. Check the title and the body before merging.`,
    );
    return [];
  }
  const directory = mkdtempSync(join(tmpdir(), "pull-request-text-"));
  const file = join(directory, "pull-request.md");
  try {
    writeFileSync(file, `${title}\n\n${body}`);
    const run = spawnSync(process.execPath, [privateTermsCheck, "--text", file], {
      encoding: "utf8",
    });
    return run.status === 0
      ? []
      : [
          `The title or the body names a private term:\n${run.stderr.replaceAll(file, "pull request")}`,
        ];
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function readArguments(): Reading | undefined {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    strict: false,
    options: {
      file: { type: "string" },
      base: { type: "string" },
    },
  });
  const { file, base, ...unknown } = values;
  if (Object.keys(unknown).length > 0) return undefined;
  return typeof file === "string" && typeof base === "string" && positionals.length === 0
    ? readFile(file, base)
    : undefined;
}

const reading = readArguments();
if (reading === undefined) {
  console.error(usage);
  process.exit(2);
}
const { pullRequest } = reading;
const read = changesOf(pullRequest);
const problems = [
  ...reading.problems,
  ...("cannotRead" in read ? [read.cannotRead] : []),
  ...evidenceProblems(pullRequest.body, "changes" in read ? read.changes : undefined),
  ...privateTermProblems(pullRequest),
];
for (const problem of problems) console.error(problem);
process.exit(problems.length === 0 ? 0 : 1);
