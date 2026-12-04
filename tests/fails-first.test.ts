import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { findingOf, trialOf, type FixCommit } from "#/scripts/fails-first.ts";
import type { ObservedTest } from "#/scripts/skill-checks.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

function fix(kept: readonly string[], deleted: readonly string[] = []): FixCommit {
  return {
    sha: "5b1089723a4e",
    subject: "fix(skills): hash the trees a skill covers",
    kept,
    deleted,
  };
}

function observed(...states: ObservedTest["state"][]): ObservedTest[] {
  return states.map((state, index) => ({
    file: "tests/skill-checks.test.ts",
    name: `test ${index}`,
    state,
    messages: [],
    ms: 1,
  }));
}

test(
  "a fix runs its changed test files on its parent with every verification file it adds, changes or deletes applied, and none of its sources",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    expect(
      trialOf(
        fix(
          [
            "apps/playground/tests/support/tabs.ts",
            "apps/playground/tests/tabs-protocol.test.ts",
            "formal/tabs/drive-click.chart.ts",
            "AGENTS.md",
          ],
          ["apps/playground/tests/support/key-scroll.ts", "formal/tabs/drive-click.model.ts"],
        ),
      ),
    ).toEqual({
      kind: "run",
      written: [
        "apps/playground/tests/support/tabs.ts",
        "apps/playground/tests/tabs-protocol.test.ts",
      ],
      deleted: ["apps/playground/tests/support/key-scroll.ts"],
      tests: ["apps/playground/tests/tabs-protocol.test.ts"],
      sources: "code",
    });
  },
);

test(
  "a fix that changes only verification files is skipped, because its parent has the same sources",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    expect(
      trialOf(
        fix(
          ["tests/support/git.ts", "tests/pull-request-checks.test.ts"],
          ["tests/support/old.ts"],
        ),
      ),
    ).toMatchObject({ kind: "skip", reason: expect.stringContaining("only verification files") });
  },
);

test(
  "a fix with no test file that Vitest runs alone is skipped: a skill's checks.ts, or the story spec that runs after the stories projects",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    for (const kept of [
      [".agents/skills/verify-color-scheme/checks.ts", "scripts/run-skill-checks.ts"],
      ["apps/storybook/tests/story-spec.test.ts", "scripts/story-controls.ts"],
    ]) {
      expect(trialOf(fix(kept))).toMatchObject({
        kind: "skip",
        reason: expect.stringContaining("no test file that Vitest runs alone"),
      });
    }
  },
);

test(
  "a fix's tests hold it when one fails on its parent, and are a problem when all pass, none runs, they time out or write no report",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const trial = trialOf(fix(["scripts/run-skill-checks.ts", "tests/skill-checks.test.ts"]));
    if (trial.kind !== "run") throw new Error("expected a run");

    expect(
      findingOf("5b10897", trial, { timedOut: false, tests: observed("passed", "failed") }),
    ).toEqual({
      ok: true,
      line: "5b10897: its tests (tests/skill-checks.test.ts) fail on its parent.",
    });
    expect(
      findingOf("5b10897", trial, { timedOut: false, tests: observed("passed", "skipped") }),
    ).toEqual({
      ok: false,
      line: "5b10897 is a fix whose tests (tests/skill-checks.test.ts) pass on its parent with only the commit's verification files applied: all 1 passed. Add a test that fails without the fix's change to its sources.",
    });
    for (const run of [
      { timedOut: false, tests: observed("skipped") },
      { timedOut: true, tests: undefined },
      { timedOut: false, tests: undefined },
    ]) {
      expect(findingOf("5b10897", trial, run).ok).toBe(false);
    }
  },
);

test(
  "a fix whose tests pass on its parent holds when outside verification files it changes only Markdown, and a Markdown fix a test reads still runs",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const trial = trialOf(
      fix([
        ".agents/skills/verify-served-page/SKILL.md",
        "AGENTS.md",
        "apps/playground/tests/support/opening.ts",
        "apps/playground/tests/tabs-protocol.test.ts",
      ]),
    );

    if (trial.kind !== "run") throw new Error("expected a run");

    expect(trial.sources).toBe("Markdown");
    expect(findingOf("f7dac3c", trial, { timedOut: false, tests: observed("passed") }).ok).toBe(
      true,
    );
  },
);

test(
  "the pull request workflow runs the fails-first check over the commits the pull request adds, in a step that only calls the script",
  { tags: ["rule:commit-fix-fails-first"] },
  () => {
    const workflow = readFileSync(
      join(repositoryRoot, ".github/workflows/pull-request.yml"),
      "utf8",
    );

    expect(workflow).toContain(
      '      - run: node scripts/check-fails-first.ts "$PULL_REQUEST_BASE" "$PULL_REQUEST_HEAD"\n        env:\n          PULL_REQUEST_BASE: ${{ github.event.pull_request.base.sha }}\n          PULL_REQUEST_HEAD: ${{ github.event.pull_request.head.sha }}\n',
    );
  },
);
