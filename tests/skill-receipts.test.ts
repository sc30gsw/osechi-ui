import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  footer,
  type PullRequestChanges,
  problemsOf,
  receiptLine,
  reviewLines,
} from "#/scripts/pull-request-text.ts";
import { coveredDigest, type CoveredDigest } from "#/scripts/verification-skills.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";
import { workspaceFile } from "#/scripts/workspace-file.ts";

const textCheck = join(repositoryRoot, "scripts/check-pull-request-text.ts");
const digest = (hex: string) => hex as CoveredDigest;

function problems(coverage: PullRequestChanges["coverage"], receipt = "") {
  return problemsOf(
    {
      title: "build(deps): bump the catalog",
      body: `## Scope\n\nText.\n\n## Verification\n\n${receipt}\n\n${footer}\n`,
    },
    { files: [], commits: [], coverage, appSkills: [] },
  ).filter((problem) => problem.includes("receipt") || problem.includes("covered tree"));
}

test("receiptProblems refuses missing, duplicate, stale or unneeded receipts and accepts the head digest", () => {
  const coverage = [
    { skill: "verify-primitives", base: digest("111111111111"), head: digest("aaaaaaaaaaaa") },
    { skill: "verify-story-contract", base: digest("222222222222"), head: digest("bbbbbbbbbbbb") },
    { skill: "verify-color-scheme", base: digest("333333333333"), head: digest("333333333333") },
  ];
  expect(problems(coverage)).toEqual([
    expect.stringContaining("verify-primitives owes a skill-check receipt"),
    expect.stringContaining("verify-story-contract owes a skill-check receipt"),
  ]);
  expect(
    problems(
      coverage,
      `${receiptLine}verify-primitives 111111111111, verify-story-contract bbbbbbbbbbbb`,
    ),
  ).toEqual([
    "verify-primitives was checked at 111111111111, but its covered tree at the head digests to aaaaaaaaaaaa. Take its receipt from the CI run of the pushed head and replace the line with it.",
  ]);
  expect(
    problems(
      coverage,
      `${receiptLine}verify-primitives aaaaaaaaaaaa, verify-story-contract bbbbbbbbbbbb, verify-color-scheme 333333333333`,
    ),
  ).toEqual([
    "verify-color-scheme has a skill-check receipt, but its covered tree did not change. Drop it, so the body states nothing stale.",
  ]);
  expect(
    problems(
      coverage,
      `${receiptLine}verify-primitives aaaaaaaaaaaa, verify-story-contract bbbbbbbbbbbb`,
    ),
  ).toEqual([]);
  expect(
    problems(
      coverage,
      `${receiptLine}verify-primitives aaaaaaaaaaaa
${receiptLine}verify-story-contract bbbbbbbbbbbb`,
    ),
  ).toEqual([]);
  expect(
    problems(
      coverage,
      `${receiptLine}verify-primitives 111111111111
${receiptLine}verify-primitives aaaaaaaaaaaa, verify-story-contract bbbbbbbbbbbb`,
    ),
  ).toEqual([
    "verify-primitives has more than one skill-check receipt. Keep only the receipt that run-skill-checks prints for the head.",
  ]);
});

test(
  "the text check asks for no receipt from a deleted skill",
  { tags: ["rule:pull-request-text-one-minute"] },
  async () => {
    await inTemporaryTree({ [workspaceFile]: "catalog: {}\n" }, (root) => {
      const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
      const skill = "verify-old";
      const write = (file: string, text: string, message: string) => {
        mkdirSync(dirname(join(root, file)), { recursive: true });
        writeFileSync(join(root, file), text);
        git("add", "--all");
        git("commit", "--quiet", `--message=${message}`);
      };
      const check = (body: string) => {
        writeFileSync(join(root, ".git/pull-request.md"), `test: delete a skill\n\n${body}`);
        return spawnSync(
          process.execPath,
          [textCheck, "--file", join(root, ".git/pull-request.md"), "--base", "main"],
          {
            cwd: root,
            encoding: "utf8",
            env: { ...process.env, OSECHI_PRIVATE_TERMS: "" },
          },
        ).stderr;
      };
      git("init", "--quiet", "--initial-branch=main");
      write(
        `.agents/skills/${skill}/SKILL.md`,
        `# Verify old\n\n| Covered code | What the checks assume about it |\n| --- | --- |\n| \`src\` | fixture |\n`,
        "add skill",
      );
      write(`.agents/skills/${skill}/checks.ts`, "export default {};\n", "add checks");
      write("src/index.ts", "export const x = 1;\n", "add code");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "--create", "topic");
      git("rm", "--quiet", "-r", `.agents/skills/${skill}`);
      git("commit", "--quiet", "--message=delete the skill");
      const reviewed = git("rev-parse", "--short=8", "HEAD");
      const body = `## Specification\n\nText.\n\n## Scope\n\nText.\n\n## Verification\n\n${reviewLines["comment-sicko"]}${reviewed}.\n${reviewLines.Thermos}${reviewed}.\n\n${footer}\n`;
      expect(check(body)).toBe("");
    });
  },
);

test(
  "coveredDigest is insensitive to order, sensitive to covered object ids, and blind outside the covered set",
  { tags: ["rule:skill-checks-data-runner"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(
        fc.uniqueArray(fc.stringMatching(/^p[0-9a-f]{1,8}$/), { minLength: 1, maxLength: 8 }),
        fc.array(fc.stringMatching(/^[0-9a-f]{40}$/), { minLength: 8, maxLength: 8 }),
        fc.nat(7),
        (paths, ids, changed) => {
          const idsAt = new Map(paths.map((path, index) => [path, ids[index] as string]));
          const lookup = (path: string) => idsAt.get(path);
          const first = coveredDigest(paths, lookup);
          expect(coveredDigest([...paths].reverse(), lookup)).toBe(first);
          const changedIds = new Map(idsAt);
          changedIds.set(paths[changed % paths.length] as string, "0".repeat(40));
          expect(coveredDigest(paths, (path) => changedIds.get(path))).not.toBe(first);
          expect(
            coveredDigest(paths, (path) => (path === "outside" ? undefined : lookup(path))),
          ).toBe(first);
        },
      ),
      { numRuns: 50 },
    );
  },
);

test(
  "the text check refuses the #54 lag, a stale receipt, and accepts the receipt at the head",
  { tags: ["rule:pull-request-text-one-minute"] },
  async () => {
    await inTemporaryTree({ [workspaceFile]: "catalog: {}\n" }, (root) => {
      const git = (...args: string[]) => gitInScratchRepository(root, args).trim();
      const skill = "verify-primitives";
      const skillFile = `.agents/skills/${skill}/SKILL.md`;
      const checksFile = `.agents/skills/${skill}/checks.ts`;
      const write = (file: string, text: string, message: string) => {
        mkdirSync(dirname(join(root, file)), { recursive: true });
        writeFileSync(join(root, file), text);
        git("add", "--all");
        git("commit", "--quiet", `--message=${message}`);
        return git("rev-parse", "HEAD");
      };
      const check = (body: string) => {
        writeFileSync(
          join(root, ".git/pull-request.md"),
          `build(deps): bump the catalog\n\n${body}`,
        );
        return spawnSync(
          process.execPath,
          [textCheck, "--file", join(root, ".git/pull-request.md"), "--base", "main"],
          {
            cwd: root,
            encoding: "utf8",
            env: { ...process.env, OSECHI_PRIVATE_TERMS: "" },
          },
        ).stderr;
      };
      const skillText = `# Verify primitives\n\n| Covered code | What the checks assume about it |\n| --- | --- |\n| \`packages/primitives\`, \`pnpm-workspace.yaml\` | fixture |\n`;
      git("init", "--quiet", "--initial-branch=main");
      write(skillFile, skillText, "add skill");
      write(checksFile, "export default {};\n", "add checks");
      write("packages/primitives/index.ts", "export const x = 1;\n", "add code");
      git("update-ref", "refs/remotes/origin/main", "main");
      git("switch", "--quiet", "--create", "topic");
      write(workspaceFile, "catalog: { a: 2 }\n", "bump");
      expect(git("diff", "--name-status", "main", "HEAD")).toBe(`M\t${workspaceFile}`);
      const reviewed = git("rev-parse", "--short=8", "HEAD");
      const body = (line = "") =>
        `## Specification\n\nText.\n\n## Scope\n\nText.\n\n## Verification\n\n${reviewLines["comment-sicko"]}${reviewed}.\n${reviewLines.Thermos}${reviewed}.\n${line}\n\n${footer}\n`;
      expect(check(body())).toContain(`${skill} owes a skill-check receipt`);
      const objectIds = new Map(
        git("ls-tree", "-r", "-t", "-z", "HEAD")
          .split("\0")
          .filter(Boolean)
          .flatMap((entry) => {
            const match = /^[0-7]+ \w+ ([0-9a-f]{40})\t(.+)$/.exec(entry);
            return match === null ? [] : [[match[2] as string, match[1] as string] as const];
          }),
      );
      const headDigest = coveredDigest(["packages/primitives", workspaceFile, checksFile], (path) =>
        objectIds.get(path),
      );
      expect(check(body(`${receiptLine}${skill} 111111111111`))).toContain(
        "was checked at 111111111111",
      );
      expect(check(body(`${receiptLine}${skill} ${headDigest}`))).toBe("");
    });
  },
);
