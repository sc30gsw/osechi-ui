import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { tmpdir } from "node:os";
import { sharedSkills } from "#/scripts/agent-kit.ts";
import { commitsBetween, gitRun, pathsIn } from "#/scripts/git.ts";
import {
  featureMapIndex,
  pathsReachingTheMap,
  verificationSkillKind,
} from "#/scripts/verification-skills.ts";
import { coverageOf, type TreeRead, withTrees } from "#/scripts/skill-coverage.ts";
import { parseMarkdown } from "#/scripts/markdown.ts";
import { chartSyntaxProblems } from "#/scripts/mermaid-syntax.ts";
import {
  type AppSkill,
  type Checked,
  type PullRequestChanges,
  type PullRequestText,
  type SkillCoverage,
  problemsOf,
} from "#/scripts/pull-request-text.ts";

const privateTermsCheck = join(import.meta.dirname, "check-private-terms.mjs");
const privateTermsVariable = "OSECHI_PRIVATE_TERMS";
const usage =
  "usage: check-pull-request-text.ts --file <title on line 1, a blank line 2, the body from line 3> --base <base branch> [--ignore-footer]";

type PullRequest = PullRequestText & { baseBranch: string; head: string | undefined };
type Reading = { pullRequest: PullRequest; problems: string[]; checked: Checked };

function commitOf(revision: string): string | undefined {
  return (
    gitRun(["rev-parse", "--verify", "--quiet", `${revision}^{commit}`]).stdout.trim() || undefined
  );
}

function readFile(file: string, baseBranch: string, checked: Checked): Reading {
  const [title = "", second = "", ...body] = readFileSync(file, "utf8")
    .replaceAll("\r\n", "\n")
    .split("\n");
  const head = commitOf("HEAD");
  return {
    pullRequest: { title, body: body.join("\n"), baseBranch, head },
    checked,
    problems:
      second.trim() === ""
        ? []
        : [
            `${file}: line 2 is "${second}". Leave it blank, with the title on line 1 and the body from line 3.`,
          ],
  };
}

function appSkillsIn({ directory }: TreeRead): AppSkill[] {
  const skills = join(directory, sharedSkills);
  if (!existsSync(skills)) return [];
  return readdirSync(skills)
    .filter((skill) => verificationSkillKind(join(skills, skill)) === "app")
    .sort()
    .map((skill) => ({
      skill,
      paths: pathsReachingTheMap(readFileSync(join(skills, skill, featureMapIndex), "utf8")),
    }));
}

function skillsOf(
  base: string,
  head: string,
): { coverage: SkillCoverage[]; appSkills: AppSkill[] } {
  return withTrees(base, head, (baseTree, headTree) => ({
    coverage: coverageOf({ commit: base, tree: baseTree }, { commit: head, tree: headTree }),
    appSkills: appSkillsIn(headTree),
  }));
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
  const diff = gitRun(["diff", "--name-only", "--no-renames", "-z", `${base}...${head}`]);
  if (diff.status !== 0) return cannotRead(`git cannot compare ${remote} with ${head}`);
  const mergeBase = gitRun(["merge-base", base, head]);
  if (mergeBase.status !== 0 || mergeBase.stdout.trim() === "") {
    return cannotRead(`git cannot find the merge-base of ${remote} and ${head}`);
  }
  return {
    changes: {
      files: pathsIn(diff.stdout),
      commits: commitsBetween(base, head),
      ...skillsOf(mergeBase.stdout.trim(), head),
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
      "ignore-footer": { type: "boolean" },
    },
  });
  const { file, base, "ignore-footer": ignoreFooter, ...unknown } = values;
  if (Object.keys(unknown).length > 0) return undefined;
  return typeof file === "string" && typeof base === "string" && positionals.length === 0
    ? readFile(file, base, { footer: ignoreFooter !== true })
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
  ...problemsOf(pullRequest, "changes" in read ? read.changes : undefined, reading.checked),
  ...(await chartSyntaxProblems(parseMarkdown(pullRequest.body.trimEnd()))),
  ...privateTermProblems(pullRequest),
];
for (const problem of problems) console.error(problem);
process.exit(problems.length === 0 ? 0 : 1);
