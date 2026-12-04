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

const input = JSON.parse(readFileSync(0, "utf8"));
const call = input.tool_input ?? {};
if (agentTools.has(input.tool_name) && !inheriting.has(call.subagent_type)) {
  const missing = [...fieldFixedBy.keys()].filter(
    (field) => isOffered(field) && !isGiven(call[field]),
  );
  if (missing.length > 0) {
    console.error(
      `Refused: the agent call has no ${missing.join(" and ")}. Pass both model and effort on every agent call, as the model rule of pstack's setup gives for the agent's role. For a role that rule leaves to the parent, pass this session's own model and effort.`,
    );
    process.exit(2);
  }
}
