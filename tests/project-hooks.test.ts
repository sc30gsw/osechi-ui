import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const dispatcher = join(repositoryRoot, "scripts/run-project-hooks.mjs");
let outside = "";

function runFrom(
  directory: string,
  call: object,
  projectDir: string | undefined,
): { status: number | null; said: string } {
  const env = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  if (projectDir !== undefined) env.CLAUDE_PROJECT_DIR = projectDir;
  const run = spawnSync(process.execPath, [dispatcher], {
    cwd: directory,
    env,
    input: JSON.stringify(call),
    encoding: "utf8",
  });
  return { status: run.status, said: run.stderr };
}

const bash = (command: string) => ({ tool_name: "Bash", tool_input: { command } });
const agent = (tool_input: object) => ({ tool_name: "Agent", tool_input });

beforeEach(() => {
  outside = mkdtempSync(join(tmpdir(), "project-hooks-"));
});

afterEach(() => {
  rmSync(outside, { recursive: true, force: true });
});

describe("the repository's hooks, run from a session that starts outside it", () => {
  test.each([
    ["git stash", bash("git stash"), "Commit work in progress to your own branch"],
    [
      "git push --force",
      bash("git push --force"),
      "Merge the base into your branch with git merge -m",
    ],
    ["pkill node", bash("pkill node"), "pkill stops every process whose name matches"],
    [
      "an agent call with no model",
      agent({ subagent_type: "general-purpose" }),
      "no model and effort",
    ],
  ])(
    "refuses %s, with the words of the hook that refuses it",
    { tags: ["rule:project-hooks-reach-every-thread"] },
    (_name, call, words) => {
      const run = runFrom(outside, call, undefined);

      expect(run.status).toBe(2);
      expect(run.said).toContain(words);
    },
  );

  test.each([
    ["a harmless command", bash("git status")],
    ["an agent call with model and effort", agent({ model: "opus", effort: "high" })],
    ["a tool no hook names", { tool_name: "Read", tool_input: { file_path: "/tmp/x" } }],
  ])("lets %s run", (_name, call) => {
    expect(runFrom(outside, call, undefined)).toEqual({ status: 0, said: "" });
  });

  test("does nothing where the repository's own settings already run the hooks", () => {
    expect(runFrom(outside, bash("git stash"), repositoryRoot)).toEqual({ status: 0, said: "" });
  });

  test("still runs them when the project directory is another repository", () => {
    expect(runFrom(outside, bash("git stash"), outside).status).toBe(2);
  });

  test("runs every hook, and blocks on a later exit 2 after an earlier exit 1", () => {
    const repository = mkdtempSync(join(tmpdir(), "project-hooks-copy-"));
    try {
      mkdirSync(join(repository, "scripts"));
      mkdirSync(join(repository, ".claude"));
      copyFileSync(dispatcher, join(repository, "scripts/run-project-hooks.mjs"));
      writeFileSync(
        join(repository, ".claude/settings.json"),
        JSON.stringify({
          hooks: {
            PreToolUse: [
              {
                matcher: "Read",
                hooks: [
                  { type: "command", command: "echo one >&2; exit 1" },
                  { type: "command", command: "echo two >&2; exit 2" },
                ],
              },
            ],
          },
        }),
      );
      const run = spawnSync(process.execPath, [join(repository, "scripts/run-project-hooks.mjs")], {
        cwd: outside,
        input: JSON.stringify({ tool_name: "Read", tool_input: {} }),
        encoding: "utf8",
      });

      expect({ status: run.status, said: run.stderr }).toEqual({ status: 2, said: "one\ntwo\n" });
    } finally {
      rmSync(repository, { recursive: true, force: true });
    }
  });

  test.each([
    ["exit 2", 2],
    ["exit 1", 1],
  ])(
    "carries the stderr and the status of a hook that fails with %s, under a star matcher",
    (_name, status) => {
      const repository = mkdtempSync(join(tmpdir(), "project-hooks-copy-"));
      try {
        mkdirSync(join(repository, "scripts"));
        mkdirSync(join(repository, ".claude"));
        copyFileSync(dispatcher, join(repository, "scripts/run-project-hooks.mjs"));
        writeFileSync(
          join(repository, ".claude/settings.json"),
          JSON.stringify({
            hooks: {
              PreToolUse: [
                {
                  matcher: "*",
                  hooks: [{ type: "command", command: `echo said >&2; exit ${status}` }],
                },
              ],
            },
          }),
        );
        const run = spawnSync(
          process.execPath,
          [join(repository, "scripts/run-project-hooks.mjs")],
          {
            cwd: outside,
            input: JSON.stringify({ tool_name: "Read", tool_input: {} }),
            encoding: "utf8",
          },
        );

        expect({ status: run.status, said: run.stderr }).toEqual({ status, said: "said\n" });
      } finally {
        rmSync(repository, { recursive: true, force: true });
      }
    },
  );
});
