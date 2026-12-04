import { readFileSync } from "node:fs";

const agentTools = new Set(["Agent", "Task"]);
const inheriting = new Set(["fork"]);
const modelForced = new Set(["1", "true", "yes", "on"]);
const fieldTakenOff = {
  model: (env) =>
    modelForced.has((env.CLAUDE_CODE_SUBAGENT_MODEL_FORCE ?? "").trim().toLowerCase()),
  effort: (env) => (env.CLAUDE_CODE_EFFORT_LEVEL ?? "").trim() !== "",
};

function isGiven(value) {
  return typeof value === "string" && value.trim() !== "";
}

function whatToPass(offered) {
  return offered.length === Object.keys(fieldTakenOff).length
    ? "both model and effort"
    : offered.join(" and ");
}

const input = JSON.parse(readFileSync(0, "utf8"));
const call = input.tool_input ?? {};
if (agentTools.has(input.tool_name) && !inheriting.has(call.subagent_type)) {
  const offered = Object.keys(fieldTakenOff).filter((field) => !fieldTakenOff[field](process.env));
  const missing = offered.filter((field) => !isGiven(call[field]));
  if (missing.length > 0) {
    console.error(
      `Refused: the agent call has no ${missing.join(" and ")}. Pass ${whatToPass(offered)} on every agent call, as the model rule of pstack's setup gives for the agent's role. For a role that rule leaves to the parent, pass this session's own values.`,
    );
    process.exit(2);
  }
}
