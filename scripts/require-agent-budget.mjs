import { readFileSync } from "node:fs";

const agentTools = new Set(["Agent", "Task"]);
const inheriting = new Set(["fork"]);
const fieldFixedBy = new Map([
  ["model", "CLAUDE_CODE_SUBAGENT_MODEL_FORCE"],
  ["effort", "CLAUDE_CODE_EFFORT_LEVEL"],
]);

function isGiven(value) {
  return typeof value === "string" && value.trim() !== "";
}

function isOffered(field) {
  return !process.env[fieldFixedBy.get(field)];
}

function whatToPass(offered) {
  return offered.length === fieldFixedBy.size ? "both model and effort" : offered.join(" and ");
}

const input = JSON.parse(readFileSync(0, "utf8"));
const call = input.tool_input ?? {};
if (agentTools.has(input.tool_name) && !inheriting.has(call.subagent_type)) {
  const offered = [...fieldFixedBy.keys()].filter(isOffered);
  const missing = offered.filter((field) => !isGiven(call[field]));
  if (missing.length > 0) {
    console.error(
      `Refused: the agent call has no ${missing.join(" and ")}. Pass ${whatToPass(offered)} on every agent call, as the model rule of pstack's setup gives for the agent's role. For a role that rule leaves to the parent, pass this session's own values.`,
    );
    process.exit(2);
  }
}
