import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { git } from "#/scripts/git.ts";
import {
  lockedSkills,
  lockHashOf,
  skillsLockFile,
  vendorScript,
} from "#/scripts/package-skills.ts";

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
    git(["clone", "--quiet", "--depth=1", repository, clone]);
    const newest = git(["rev-parse", "HEAD"], { cwd: clone }).trim();
    return pinned.flatMap(({ name, commit, skillPath, computedHash }) => {
      const compare = `https://github.com/${solidSkillsSource}/compare/${commit}...${newest}`;
      const vendor = `record ${newest} as its commit in ${skillsLockFile}, then run node ${vendorScript} ${name}.`;
      if (!existsSync(join(clone, skillPath))) {
        return [
          `${name}: ${solidSkillsSource} no longer has ${skillPath}. Read ${compare}. If the skill moved, record its new skillPath and ${vendor} Otherwise remove it from ${skillsLockFile}, .agents/skills and .claude/skills.`,
        ];
      }
      if (lockHashOf(join(clone, dirname(skillPath))) === computedHash) return [];
      return [
        `${name}: the newest ${solidSkillsSource} has other files for this skill than ${skillsLockFile} records. Read ${compare}, ${vendor}`,
      ];
    });
  } finally {
    rmSync(clone, { recursive: true, force: true });
  }
}
