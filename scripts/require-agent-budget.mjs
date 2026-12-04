import { readFileSync } from "node:fs";

const agentTools = new Set(["Agent", "Task"]);
const inheriting = new Set(["fork"]);
const fields = ["model", "effort"];

function isGiven(value) {
  return typeof value === "string" && value.trim() !== "";
}

const input = JSON.parse(readFileSync(0, "utf8"));
const call = input.tool_input ?? {};
if (agentTools.has(input.tool_name) && !inheriting.has(call.subagent_type)) {
  const missing = fields.filter((field) => !isGiven(call[field]));
  if (missing.length > 0) {
    console.error(
      `Refused: the agent call has no ${missing.join(" and ")}. Pass both model and effort on every agent call, as the model rule of pstack's setup gives for the agent's role, so the agent does not run on the session's defaults.`,
    );
    process.exit(2);
  }
}
