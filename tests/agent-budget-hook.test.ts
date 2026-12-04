import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const hook = "scripts/require-agent-budget.mjs";
const refused = [
  { name: "no model and no effort", input: { subagent_type: "general-purpose", prompt: "go" } },
  { name: "no effort", input: { subagent_type: "pstack:poteto-agent", model: "opus" } },
  { name: "no model", input: { subagent_type: "pstack:comment-sicko", effort: "high" } },
  { name: "an empty model", input: { model: "", effort: "high" } },
  { name: "a blank effort", input: { model: "opus", effort: "  " } },
  { name: "a model that is not text", input: { model: 5, effort: "high" } },
  { name: "no subagent type", input: {} },
];
const allowed = [
  { name: "a model and an effort", input: { model: "opus", effort: "high" } },
  {
    name: "a typed agent with both",
    input: { subagent_type: "Explore", model: "sonnet", effort: "medium" },
  },
  { name: "a fork, which keeps its parent's model", input: { subagent_type: "fork" } },
];

function hookOn(toolName: string, toolInput: unknown): { status: number | null; said: string } {
  const run = spawnSync(process.execPath, [join(repositoryRoot, hook)], {
    input: JSON.stringify({ tool_name: toolName, tool_input: toolInput }),
    encoding: "utf8",
  });
  return { status: run.status, said: run.stderr };
}

test.each(refused)(
  "the Agent hook refuses a call with $name and says to pass both",
  { tags: ["rule:agent-call-names-model-effort"] },
  ({ input }) => {
    const { status, said } = hookOn("Agent", input);

    expect(status).toBe(2);
    expect(said).toContain("Pass both model and effort");
  },
);

test.each(allowed)("the Agent hook lets a call with $name run", ({ input }) => {
  expect(hookOn("Agent", input)).toEqual({ status: 0, said: "" });
});

test("the Agent hook refuses the call under the tool's earlier name too", () => {
  expect(hookOn("Task", { subagent_type: "general-purpose" }).status).toBe(2);
});

test("the Agent hook lets a tool that is not an agent run", () => {
  expect(hookOn("Bash", { command: "ls" })).toEqual({ status: 0, said: "" });
});
