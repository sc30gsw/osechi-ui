import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { vendorSkill } from "#/scripts/package-skills.ts";
import { solidSkillsBehind, solidSkillsSource } from "#/scripts/solid-skills.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { weeklyWorkflow } from "#/tests/support/weekly-workflow.ts";
import { gateJobProblems, workflowAt } from "#/tests/support/workflows.ts";

type Locked = { source?: string; commit: string; folder?: string };

function record(root: string, { source = solidSkillsSource, commit, folder = "kept" }: Locked) {
  const entry = { source, commit, skillPath: `skills/${folder}/SKILL.md`, computedHash: "0" };
  writeFileSync(join(root, "skills-lock.json"), JSON.stringify({ skills: { kept: entry } }));
}

function commitAll(upstream: string): string {
  gitInScratchRepository(upstream, ["add", "--all"]);
  gitInScratchRepository(upstream, ["commit", "-q", "-m", "A commit"]);
  return gitInScratchRepository(upstream, ["rev-parse", "HEAD"]).trim();
}

const upstreamTree = { "upstream/skills/kept/SKILL.md": "Before.", "upstream/README.md": "Read." };

test(`a skill vendored from ${solidSkillsSource} is behind once its files there change, and stays behind until its files are vendored again, whatever commit the lock records`, async () => {
  await inTemporaryTree(upstreamTree, (root) => {
    const upstream = join(root, "upstream");
    gitInScratchRepository(upstream, ["init", "-q"]);
    record(root, { commit: commitAll(upstream) });
    vendorSkill(root, "kept", upstream);
    writeFileSync(join(upstream, "README.md"), "Read more.");
    commitAll(upstream);

    expect(solidSkillsBehind(root, upstream)).toEqual([]);

    writeFileSync(join(upstream, "skills/kept/SKILL.md"), "After.");
    const newest = commitAll(upstream);
    const behind = [expect.stringContaining(`record ${newest} as its commit`)];

    expect(solidSkillsBehind(root, upstream)).toEqual(behind);
    record(root, { commit: newest });
    expect(solidSkillsBehind(root, upstream)).toEqual(behind);
    vendorSkill(root, "kept", upstream);
    expect(solidSkillsBehind(root, upstream)).toEqual([]);
  });
});

test("a vendored skill that moved upstream is reported as gone from its path, and passes once its new path and commit are recorded and it is vendored again", async () => {
  await inTemporaryTree(upstreamTree, (root) => {
    const upstream = join(root, "upstream");
    gitInScratchRepository(upstream, ["init", "-q"]);
    record(root, { commit: commitAll(upstream) });
    vendorSkill(root, "kept", upstream);
    gitInScratchRepository(upstream, ["mv", "skills/kept", "skills/moved"]);
    writeFileSync(join(upstream, "skills/moved/SKILL.md"), "After.");
    const newest = commitAll(upstream);

    expect(solidSkillsBehind(root, upstream)).toEqual([
      expect.stringContaining("no longer has skills/kept/SKILL.md"),
    ]);
    record(root, { commit: newest, folder: "moved" });
    expect(solidSkillsBehind(root, upstream)).toHaveLength(1);
    vendorSkill(root, "kept", upstream);
    expect(solidSkillsBehind(root, upstream)).toEqual([]);
  });
});

test(`the check refuses a lock that vendors no skill of ${solidSkillsSource}, and a repository it cannot read`, async () => {
  await inTemporaryTree({}, (root) => {
    record(root, { source: "someone/skills", commit: "0".repeat(40) });
    expect(() => solidSkillsBehind(root)).toThrow("vendors no skill");
    record(root, { commit: "0".repeat(40) });
    expect(() => solidSkillsBehind(root, join(root, "missing"))).toThrow("git clone");
  });
});

test("the solid-skills job is a gate job that runs the check of the skills vendored from solid-skills", () => {
  expect(
    gateJobProblems(
      workflowAt(weeklyWorkflow),
      "solid-skills",
      "node scripts/check-solid-skills.ts",
    ),
  ).toEqual([]);
});
