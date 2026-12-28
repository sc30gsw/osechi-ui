import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { sharedSkills } from "#/scripts/agent-kit.ts";
import { git, pathsIn } from "#/scripts/git.ts";
import { isOutsideSkillFile } from "#/tests/support/outside-skills.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const openPullRequest = ".agents/skills/open-pull-request/SKILL.md";
const scriptFiles = ["*.ts", "*.tsx", "*.mjs", "*.js"];
const testFolder = /(^|\/)tests\//;
const writesAStatechart = /["'`]stateDiagram/;

test(
  "no module outside the tests and the vendored skills writes a statechart, so pstack's statechart plugin draws every chart",
  { tags: ["rule:model-chart-drawn-pstack"] },
  () => {
    const listed = git([
      "-C",
      repositoryRoot,
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
      "--",
      ...scriptFiles,
    ]);
    const drawing = pathsIn(listed)
      .filter((path) => !isOutsideSkillFile(path))
      .filter((path) => !testFolder.test(path) && existsSync(join(repositoryRoot, path)))
      .filter((path) => writesAStatechart.test(readFileSync(join(repositoryRoot, path), "utf8")))
      .map(
        (path) =>
          `${path} writes a Mermaid statechart. Delete it: pstack's statechart plugin draws each model's chart, through scripts/chart-model.ts and the Statechart step of open-pull-request.`,
      );

    expect(drawing).toEqual([]);
  },
);

const chartScript = /\bscripts\/(?:[\w.-]+\/)*[\w.-]*chart[\w.-]*\.ts\b/g;

function read(path: string): string {
  return readFileSync(join(repositoryRoot, path), "utf8");
}

test(
  "no skill but open-pull-request names a script that charts a model, so its Statechart step is the one place that says how",
  { tags: ["rule:model-chart-drawn-pstack"] },
  () => {
    const documents = trackedFiles().filter(
      (path) => path.startsWith(`${sharedSkills}/`) && path.endsWith(".md"),
    );
    const named = documents
      .filter((path) => path !== openPullRequest)
      .flatMap((path) =>
        [...new Set(read(path).match(chartScript))].map(
          (script) =>
            `${path} names ${script}. Say only that pstack's statechart skill reads the result, and leave how a model is charted to the Statechart step of ${openPullRequest}.`,
        ),
      );

    expect(documents).toContain(openPullRequest);
    expect(
      readFileSync(join(repositoryRoot, openPullRequest), "utf8").match(chartScript),
    ).not.toBeNull();
    expect(named).toEqual([]);
  },
);
