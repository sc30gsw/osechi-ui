import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { git, gitFailure, gitRun } from "#/scripts/git.ts";
import { lockedSkills, skillsLockFile, vendorScript } from "#/scripts/package-skills.ts";

export const solidSkillsSource = "lxsmnsyc/solid-skills";

export function solidSkillsBehind(
  root: string,
  repository = `https://github.com/${solidSkillsSource}.git`,
): string[] {
  const pinned = Object.entries(lockedSkills(root)).flatMap(([name, locked]) =>
    "pinned" in locked && locked.pinned.source === solidSkillsSource
      ? [{ name, ...locked.pinned }]
      : [],
  );
  if (pinned.length === 0) {
    throw new Error(`${skillsLockFile} vendors no skill of ${solidSkillsSource}.`);
  }
  const clone = mkdtempSync(join(tmpdir(), "solid-skills-"));
  try {
    git(["clone", "--quiet", "--no-checkout", repository, clone]);
    const newest = git(["rev-parse", "HEAD"], { cwd: clone }).trim();
    return pinned.flatMap(({ name, commit, skillPath }) => {
      const comparison = ["diff", "--quiet", commit, newest, "--", dirname(skillPath)];
      const compared = gitRun(comparison, { cwd: clone });
      if (compared.status === 0) return [];
      if (compared.status !== 1) throw gitFailure(comparison, compared, { cwd: clone });
      const compare = `https://github.com/${solidSkillsSource}/compare/${commit}...${newest}`;
      if (git(["ls-tree", "--name-only", newest, "--", skillPath], { cwd: clone }) === "") {
        return [
          `${name}: ${solidSkillsSource} no longer has ${skillPath}. Read ${compare}. If the skill moved, record its new path and commit in ${skillsLockFile}. Otherwise remove it from there, .agents/skills and .claude/skills.`,
        ];
      }
      return [
        `${name}: ${solidSkillsSource} changed this skill after ${commit}, the commit ${skillsLockFile} records. Read ${compare}, record ${newest} as its commit, then run node ${vendorScript} ${name}.`,
      ];
    });
  } finally {
    rmSync(clone, { recursive: true, force: true });
  }
}
