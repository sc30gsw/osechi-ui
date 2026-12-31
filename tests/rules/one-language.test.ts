import { realpathSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { scriptFilesIn, scriptFilesInDotDirectoriesIn } from "#/scripts/repository.ts";
import { filesLoadedByAHook } from "#/scripts/subpath-imports.ts";
import { posix } from "#/scripts/subpath.ts";
import { isOutsideSkillFile } from "#/tests/support/outside-skills.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const javaScript = /\.[cm]?jsx?$/;
const hookScript = /\.mjs$/;
const hooksForSessionsOutsideTheRepository = "scripts/run-project-hooks.mjs";
const whyAHookIsJavaScript =
  "Claude Code starts a hook under whichever node it finds, and a Node before 22.18 cannot start a .ts file, so the hook would refuse nothing";

function problemsIn(root: string): string[] {
  const realRoot = realpathSync(root);
  const loadedByAHook = filesLoadedByAHook(root).add(
    join(realRoot, hooksForSessionsOutsideTheRepository),
  );
  const scripts = [...scriptFilesIn(root), ...scriptFilesInDotDirectoriesIn(root)].map(posix);
  return scripts
    .filter((path) => !isOutsideSkillFile(path))
    .flatMap((path) => {
      if (loadedByAHook.has(join(realRoot, path))) {
        return hookScript.test(path)
          ? []
          : [`${path}: a hook loads this file. Write it as .mjs. ${whyAHookIsJavaScript}.`];
      }
      return javaScript.test(path)
        ? [
            `${path}: write it in TypeScript, as ${path.replace(javaScript, path.endsWith("x") ? ".tsx" : ".ts")}. Only a script a hook of .claude/settings.json loads, and ${hooksForSessionsOutsideTheRepository}, stay JavaScript.`,
          ]
        : [];
    });
}

test(
  "every script is TypeScript, except what a hook of .claude/settings.json loads, which stays .mjs so that a Node too old for .ts still runs the hook",
  { tags: ["rule:scripts-in-typescript"] },
  () => {
    expect(filesLoadedByAHook().size).toBeGreaterThan(0);
    expect(problemsIn(repositoryRoot)).toEqual([]);
  },
);

test(
  "the rule refuses a script in JavaScript under each of its extensions and a hook in TypeScript, and lets a hook, what it loads and the script that runs the hooks stay .mjs",
  { tags: ["rule:scripts-in-typescript"] },
  async () => {
    const hook = (script: string) => ({
      type: "command",
      command: `node "$CLAUDE_PROJECT_DIR"/${script}`,
    });
    await inTemporaryTree(
      {
        "package.json": JSON.stringify({ name: "hooked", type: "module" }),
        ".claude/settings.json": JSON.stringify({
          hooks: {
            PreToolUse: [
              { matcher: "Bash", hooks: [hook("scripts/hook.mjs"), hook("scripts/typed-hook.ts")] },
            ],
          },
        }),
        "scripts/hook.mjs": 'import { words } from "./words.mjs";\nwords();\n',
        "scripts/words.mjs": "export const words = () => [];\n",
        "scripts/typed-hook.ts": "export {};\n",
        [hooksForSessionsOutsideTheRepository]: "export {};\n",
        "packages/a/build.mjs": "export {};\n",
        "packages/a/config.cjs": "module.exports = {};\n",
        "packages/a/src/index.ts": "export {};\n",
        "packages/a/src/view.jsx": "export {};\n",
        ".claude/stray.mjs": "export {};\n",
        ".claude/worktrees/other/scripts/hook.mjs": "export {};\n",
        ".source/stray.mjs": "export {};\n",
        "stray.js": "export {};\n",
      },
      (root) => {
        expect(
          problemsIn(root)
            .map((problem) => problem.split(": ")[0])
            .toSorted(),
        ).toEqual([
          ".claude/stray.mjs",
          ".source/stray.mjs",
          "packages/a/build.mjs",
          "packages/a/config.cjs",
          "packages/a/src/view.jsx",
          "scripts/typed-hook.ts",
          "stray.js",
        ]);
      },
    );
  },
);
