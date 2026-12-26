import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sharedSkills } from "#/scripts/agent-kit.ts";
import { git, pathsIn } from "#/scripts/git.ts";
import {
  type CoveredDigest,
  coveredDigest,
  coveredPathsForDigest,
  verificationSkillPrefix,
} from "#/scripts/verification-skills.ts";

export type SkillCoverage = { skill: string; base: CoveredDigest; head: CoveredDigest };
type TreeRead = { directory: string; objectIds: Map<string, string> };
type CommitTree = { commit: string; tree: TreeRead };

function readTree(commit: string): TreeRead {
  const temporary = mkdtempSync(join(tmpdir(), "covered-tree-"));
  const archive = join(temporary, "tree.tar.gz");
  const directory = join(temporary, "tree");
  mkdirSync(directory);
  git(["archive", "--format=tar.gz", `--output=${archive}`, commit]);
  const extracted = spawnSync("tar", ["-xzf", archive, "-C", directory], { encoding: "utf8" });
  if (extracted.status !== 0) {
    rmSync(temporary, { recursive: true, force: true });
    throw new Error(`git archive of ${commit} cannot be extracted: ${extracted.stderr}`);
  }
  const objectIds = new Map(
    pathsIn(git(["ls-tree", "-r", "-t", "-z", commit])).flatMap((entry) => {
      const match = /^[0-7]+ \w+ ([0-9a-f]{40})\t(.+)$/.exec(entry);
      return match === null ? [] : [[match[2] ?? "", match[1] ?? ""] as const];
    }),
  );
  return { directory, objectIds };
}

export function withTrees<T>(
  base: string,
  head: string,
  use: (baseTree: TreeRead, headTree: TreeRead) => T,
): T {
  const baseTree = readTree(base);
  const headTree = readTree(head);
  try {
    return use(baseTree, headTree);
  } finally {
    rmSync(join(baseTree.directory, ".."), { recursive: true, force: true });
    rmSync(join(headTree.directory, ".."), { recursive: true, force: true });
  }
}

function checkSkillsAt(commit: string): string[] {
  return pathsIn(git(["ls-tree", "-r", "--name-only", "-z", commit, "--", sharedSkills]))
    .flatMap((path) => {
      const parts = path.split("/");
      return parts.length === 4 &&
        parts[3] === "checks.ts" &&
        parts[2]?.startsWith(verificationSkillPrefix)
        ? [parts[2]]
        : [];
    })
    .sort();
}

function digestOfSkill({ commit, tree }: CommitTree, skill: string) {
  const path = `${sharedSkills}/${skill}/SKILL.md`;
  if (!tree.objectIds.has(path)) return coveredDigest([], () => undefined);
  const text = git(["show", `${commit}:${path}`]);
  const paths = coveredPathsForDigest(text, tree.directory, skill);
  return coveredDigest(paths, (covered) => tree.objectIds.get(covered));
}

export function coverageOf(base: CommitTree, head: CommitTree): SkillCoverage[] {
  return checkSkillsAt(head.commit).map((skill) => ({
    skill,
    base: digestOfSkill(base, skill),
    head: digestOfSkill(head, skill),
  }));
}
