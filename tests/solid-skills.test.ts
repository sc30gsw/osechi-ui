import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { solidSkillsBehind, solidSkillsSource } from "#/scripts/solid-skills.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { weeklyWorkflow } from "#/tests/support/weekly-workflow.ts";
import { gateJobProblems, workflowAt } from "#/tests/support/workflows.ts";

const lockOf = (source: string, commit: string, names: readonly string[]) =>
  JSON.stringify({
    skills: Object.fromEntries(
      names.map((name) => [
        name,
        { source, commit, skillPath: `skills/${name}/SKILL.md`, computedHash: "0" },
      ]),
    ),
  });

test(`a skill vendored from ${solidSkillsSource} is behind once a later commit there changes its folder, and one whose folder no later commit changes is not`, async () => {
  await inTemporaryTree(
    { "upstream/skills/changed/SKILL.md": "Before.", "upstream/skills/kept/SKILL.md": "Kept." },
    (root) => {
      const upstream = join(root, "upstream");
      gitInScratchRepository(upstream, ["init", "-q"]);
      gitInScratchRepository(upstream, ["add", "."]);
      gitInScratchRepository(upstream, ["commit", "-q", "-m", "Before"]);
      const pinned = gitInScratchRepository(upstream, ["rev-parse", "HEAD"]).trim();
      const lock = join(root, "skills-lock.json");
      writeFileSync(lock, lockOf(solidSkillsSource, pinned, ["changed", "kept"]));

      expect(solidSkillsBehind(root, upstream)).toEqual([]);

      writeFileSync(join(upstream, "skills/changed/SKILL.md"), "After.");
      gitInScratchRepository(upstream, ["commit", "-q", "-am", "After"]);
      const newest = gitInScratchRepository(upstream, ["rev-parse", "HEAD"]).trim();

      expect(solidSkillsBehind(root, upstream)).toEqual([
        expect.stringMatching(new RegExp(`^changed: .*${pinned}.*record ${newest} as its commit`)),
      ]);

      writeFileSync(lock, lockOf(solidSkillsSource, "0".repeat(40), ["kept"]));
      expect(() => solidSkillsBehind(root, upstream)).toThrow("git diff");

      writeFileSync(lock, lockOf("someone/skills", pinned, ["changed"]));
      expect(() => solidSkillsBehind(root, upstream)).toThrow("vendors no skill");
    },
  );
});

test("a vendored skill whose folder a later commit moves or removes is reported as gone, with no advice to vendor it from the commit that lacks it", async () => {
  await inTemporaryTree({ "upstream/skills/moved/SKILL.md": "Moved." }, (root) => {
    const upstream = join(root, "upstream");
    gitInScratchRepository(upstream, ["init", "-q"]);
    gitInScratchRepository(upstream, ["add", "."]);
    gitInScratchRepository(upstream, ["commit", "-q", "-m", "Before"]);
    const pinned = gitInScratchRepository(upstream, ["rev-parse", "HEAD"]).trim();
    writeFileSync(join(root, "skills-lock.json"), lockOf(solidSkillsSource, pinned, ["moved"]));
    gitInScratchRepository(upstream, ["mv", "skills/moved", "skills/renamed"]);
    gitInScratchRepository(upstream, ["commit", "-q", "-m", "Rename"]);

    expect(solidSkillsBehind(root, upstream)).toEqual([
      expect.stringMatching(/^moved: .*no longer has skills\/moved\/SKILL\.md(?!.*as its commit)/),
    ]);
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
