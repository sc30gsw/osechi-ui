import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, expect, test } from "vite-plus/test";
import { changedSince, decide } from "#/scripts/story-spec-affected.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const manifest = (name: string, workspaceDependencies: readonly string[] = []) =>
  JSON.stringify({
    name,
    dependencies: Object.fromEntries(workspaceDependencies.map((each) => [each, "workspace:*"])),
  });

const files: Record<string, string> = {
  "package.json": "{}",
  "pnpm-lock.yaml": "",
  "AGENTS.md": "",
  "vite.config.ts": 'import "./scripts/config-helper.ts";\nconst rules = "AGENTS.md";',
  "scripts/config-helper.ts": "export {};",
  "scripts/shared.ts": "export {};",
  "scripts/unrelated.ts": "export {};",
  "apps/storybook/package.json": manifest("@x/storybook", ["@x/lib"]),
  "apps/storybook/src/A.stories.tsx": 'import "../../../scripts/shared.ts";',
  "apps/storybook/tests/story-spec.test.ts": "export {};",
  "apps/playground/package.json": manifest("@x/playground", ["@x/lib"]),
  "apps/playground/src/main.ts": "export {};",
  "packages/lib/package.json": manifest("@x/lib", ["@x/deep"]),
  "packages/lib/src/index.ts": "export {};",
  "packages/deep/package.json": manifest("@x/deep"),
  "packages/deep/src/index.ts": "export {};",
  "packages/unrelated/package.json": manifest("@x/unrelated"),
  "packages/unrelated/src/index.ts": "export {};",
  "tests/rules/a.test.ts": "export {};",
};

const roots: string[] = [];

function projectOf(contents: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "story-spec-affected-"));
  roots.push(root);
  for (const [path, text] of Object.entries(contents)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

test.for<[what: string, changed: string[]]>([
  ["a story", ["apps/storybook/src/A.stories.tsx"]],
  ["the story spec", ["apps/storybook/tests/story-spec.test.ts"]],
  ["a source file of a package Storybook depends on", ["packages/lib/src/index.ts"]],
  ["a source file of a package that package depends on", ["packages/deep/src/index.ts"]],
  ["a file a story imports from outside the app", ["scripts/shared.ts"]],
  ["a file the Vitest config imports", ["scripts/config-helper.ts"]],
  ["the Vitest config", ["vite.config.ts"]],
  ["the lockfile", ["pnpm-lock.yaml"]],
  ["the root manifest", ["package.json"]],
  ["the workflow", [".github/workflows/ci.yml"]],
  ["the workflow of TanStack Source", [".source/workflows/ci.ts"]],
  ["a file nobody has any more in the app", ["apps/storybook/src/deleted.ts"]],
  ["an unrelated file and a story", ["AGENTS.md", "apps/storybook/src/A.stories.tsx"]],
  ["no file at all", []],
])(
  "with %s changed, the story spec runs",
  { tags: ["rule:pull-request-push-main"] },
  ([, changed]) => {
    expect(decide(changed, projectOf(files)).run).toBe(true);
  },
);

test.for<[what: string, changed: string[]]>([
  ["a document", ["AGENTS.md"]],
  ["a script nothing Storybook reads imports", ["scripts/unrelated.ts"]],
  ["another app", ["apps/playground/src/main.ts"]],
  ["a package Storybook does not depend on", ["packages/unrelated/src/index.ts"]],
  ["a test of the rules", ["tests/rules/a.test.ts"]],
])(
  "with %s changed, the story spec is left out and says why",
  { tags: ["rule:pull-request-push-main"] },
  ([, changed]) => {
    const decision = decide(changed, projectOf(files));
    expect(decision.run).toBe(false);
    expect(decision.reason).toContain(`${changed.length} changed files`);
  },
);

function runScript(env: Record<string, string>) {
  const output = join(mkdtempSync(join(tmpdir(), "story-spec-output-")), "output");
  roots.push(dirname(output));
  const run = spawnSync("node", ["scripts/story-spec-affected.ts"], {
    cwd: repositoryRoot,
    encoding: "utf8",
    env: { ...process.env, ...env, GITHUB_OUTPUT: output },
  });
  const written = (() => {
    try {
      return readFileSync(output, "utf8");
    } catch {
      return "";
    }
  })();
  return { status: run.status, written };
}

test("a push to main runs the story spec", { tags: ["rule:pull-request-push-main"] }, () => {
  expect(runScript({ OSECHI_CHANGED_SINCE: "" })).toEqual({ status: 0, written: "run=true\n" });
});

test(
  "a base the checkout does not have fails the step and writes no decision",
  { tags: ["rule:pull-request-push-main"] },
  () => {
    expect(runScript({ OSECHI_CHANGED_SINCE: "origin/no-such-branch-here" })).toEqual({
      status: 1,
      written: "",
    });
  },
);

test.for<[what: string, changed: string, run: boolean]>([
  ["a source file of the library", "packages/core/src/Button.tsx", true],
  ["a story", "apps/storybook/src/Button.stories.tsx", true],
  ["the Vitest config", "vite.config.ts", true],
  ["the stories project", "apps/storybook/stories-project.ts", true],
  ["the instructions of agents", "AGENTS.md", false],
  ["a skill of the agent kit", ".agents/skills/open-pull-request/SKILL.md", false],
  ["the script that decides", "scripts/story-spec-affected.ts", true],
  ["a hook script", "scripts/refuse-git-stash.mjs", false],
])(
  "in this repository, with %s changed, the story spec run is %s",
  { tags: ["rule:pull-request-push-main"] },
  ([, changed, run]) => {
    expect(decide([changed]).run).toBe(run);
  },
);

function repositoryWith(contents: Record<string, string>): string {
  const root = projectOf(contents);
  gitInScratchRepository(root, ["init", "-q", "-b", "main"]);
  gitInScratchRepository(root, ["add", "-A"]);
  gitInScratchRepository(root, ["commit", "-q", "-m", "base"]);
  gitInScratchRepository(root, ["checkout", "-q", "-b", "change"]);
  return root;
}

function commitAll(root: string, change: () => void) {
  change();
  gitInScratchRepository(root, ["add", "-A"]);
  gitInScratchRepository(root, ["commit", "-q", "-m", "change"]);
}

test(
  "a story moved out of the app is listed by both of its paths",
  { tags: ["rule:pull-request-push-main"] },
  () => {
    const root = repositoryWith({
      "apps/storybook/src/Common.stories.tsx": "export const a = 1;\n".repeat(20),
    });
    commitAll(root, () => {
      gitInScratchRepository(root, ["mv", "apps/storybook/src/Common.stories.tsx", "Common.txt"]);
    });

    expect(changedSince("main", root).toSorted()).toEqual([
      "Common.txt",
      "apps/storybook/src/Common.stories.tsx",
    ]);
  },
);

test(
  "a path with characters beyond ASCII is listed as it is written",
  { tags: ["rule:pull-request-push-main"] },
  () => {
    const root = repositoryWith({ "README.md": "x" });
    commitAll(root, () => {
      mkdirSync(join(root, "apps/storybook/src"), { recursive: true });
      writeFileSync(join(root, "apps/storybook/src/Größe.stories.tsx"), "export {};");
    });

    expect(changedSince("main", root)).toEqual(["apps/storybook/src/Größe.stories.tsx"]);
  },
);
