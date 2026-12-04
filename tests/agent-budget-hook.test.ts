import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const hook = "scripts/require-agent-budget.mjs";
const refused = [
  {
    name: "no model and no effort",
    input: { subagent_type: "general-purpose", prompt: "go" },
    lacks: "no model and effort",
  },
  {
    name: "no effort",
    input: { subagent_type: "pstack:poteto-agent", model: "opus" },
    lacks: "no effort.",
  },
  {
    name: "no model",
    input: { subagent_type: "pstack:comment-sicko", effort: "high" },
    lacks: "no model.",
  },
  { name: "an empty model", input: { model: "", effort: "high" }, lacks: "no model." },
  { name: "a blank effort", input: { model: "opus", effort: "  " }, lacks: "no effort." },
  { name: "a model that is not text", input: { model: 5, effort: "high" }, lacks: "no model." },
  { name: "no subagent type", input: {}, lacks: "no model and effort" },
];
const fixedBySession = [
  {
    field: "model",
    kept: "effort",
    variable: "CLAUDE_CODE_SUBAGENT_MODEL_FORCE",
    value: "1",
    input: { effort: "high" },
  },
  {
    field: "effort",
    kept: "model",
    variable: "CLAUDE_CODE_EFFORT_LEVEL",
    value: "high",
    input: { model: "opus" },
  },
];
const notForcing = ["0", "false", "no", "off", "high", ""];
const sessionVariables = fixedBySession.map(({ variable }) => variable);
const allowed = [
  { name: "a model and an effort", input: { model: "opus", effort: "high" } },
  {
    name: "a typed agent with both",
    input: { subagent_type: "Explore", model: "sonnet", effort: "medium" },
  },
  { name: "a fork, which keeps its parent's model", input: { subagent_type: "fork" } },
];

function hookOn(
  toolName: string,
  toolInput: unknown,
  fixed: Record<string, string> = {},
): { status: number | null; said: string } {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !sessionVariables.includes(name)),
  );
  const run = spawnSync(process.execPath, [join(repositoryRoot, hook)], {
    input: JSON.stringify({ tool_name: toolName, tool_input: toolInput }),
    encoding: "utf8",
    env: { ...env, ...fixed },
  });
  return { status: run.status, said: run.stderr };
}

test.each(refused)(
  "the Agent hook refuses a call with $name and says to pass both",
  { tags: ["rule:agent-call-names-model-effort"] },
  ({ input, lacks }) => {
    const { status, said } = hookOn("Agent", input);

    expect(status).toBe(2);
    expect(said).toContain(lacks);
    expect(said).toContain("Pass both model and effort");
  },
);

test.each(allowed)(
  "the Agent hook lets a call with $name run",
  { tags: ["rule:agent-call-names-model-effort"] },
  ({ input }) => {
    expect(hookOn("Agent", input)).toEqual({ status: 0, said: "" });
  },
);

test.each(fixedBySession)(
  "the Agent hook asks for no $field while $variable is $value, since the tool then has no such field",
  { tags: ["rule:agent-call-names-model-effort"] },
  ({ variable, value, input }) => {
    expect(hookOn("Agent", input, { [variable]: value })).toEqual({ status: 0, said: "" });
  },
);

test.each(notForcing)(
  "the Agent hook still asks for a model while CLAUDE_CODE_SUBAGENT_MODEL_FORCE is %j, which Claude Code reads as off",
  { tags: ["rule:agent-call-names-model-effort"] },
  (value) => {
    const { status, said } = hookOn(
      "Agent",
      { effort: "high" },
      { CLAUDE_CODE_SUBAGENT_MODEL_FORCE: value },
    );

    expect(status).toBe(2);
    expect(said).toContain("no model.");
  },
);

test.each(fixedBySession)(
  "the Agent hook, with $variable at $value, still asks for the field the tool keeps and does not ask for $field",
  { tags: ["rule:agent-call-names-model-effort"] },
  ({ variable, value, field, kept }) => {
    const { status, said } = hookOn("Agent", {}, { [variable]: value });

    expect(status).toBe(2);
    expect(said).toContain(`no ${kept}.`);
    expect(said).toContain(`Pass ${kept} on every agent call`);
    expect(said).not.toContain(`no ${field}`);
  },
);

test(
  "the Agent hook refuses the call under the tool's earlier name too",
  { tags: ["rule:agent-call-names-model-effort"] },
  () => {
    expect(hookOn("Task", { subagent_type: "general-purpose" }).status).toBe(2);
  },
);

test(
  "the Agent hook lets a tool that is not an agent run",
  { tags: ["rule:agent-call-names-model-effort"] },
  () => {
    expect(hookOn("Bash", { command: "ls" })).toEqual({ status: 0, said: "" });
  },
);
