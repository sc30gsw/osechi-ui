import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repository = dirname(dirname(fileURLToPath(import.meta.url)));
const alreadyLoaded =
  process.env.CLAUDE_PROJECT_DIR !== undefined &&
  process.env.CLAUDE_PROJECT_DIR !== "" &&
  resolve(process.env.CLAUDE_PROJECT_DIR) === repository;

function matches(matcher, toolName) {
  return (
    matcher === undefined ||
    matcher === "" ||
    matcher === "*" ||
    new RegExp(`^(?:${matcher})$`).test(toolName)
  );
}

if (!alreadyLoaded) {
  const input = readFileSync(0, "utf8");
  const settings = JSON.parse(readFileSync(join(repository, ".claude", "settings.json"), "utf8"));
  const { tool_name: toolName = "" } = JSON.parse(input);
  const commands = (settings.hooks?.PreToolUse ?? [])
    .filter(({ matcher }) => matches(matcher, toolName))
    .flatMap(({ hooks }) => hooks)
    .filter(({ type }) => type === "command")
    .map(({ command }) => command);
  let failure;
  for (const command of commands) {
    const run = spawnSync("sh", ["-c", command], {
      input,
      encoding: "utf8",
      env: { ...process.env, CLAUDE_PROJECT_DIR: repository },
    });
    if (run.status !== 0) {
      process.stderr.write(run.stderr ?? "");
      if (run.status === 2) process.exit(2);
      failure ??= run.status ?? 1;
    }
  }
  if (failure !== undefined) process.exit(failure);
}
