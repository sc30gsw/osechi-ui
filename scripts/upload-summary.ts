import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { gitRun } from "#/scripts/git.ts";
import { privateTextKinds } from "#/scripts/private-text.ts";

const forge = "https://source.tanstack.com";
const repository = `${forge}/@sc30gsw/osechi-ui.git`;
const helperKey = `credential.${forge}.helper`;
const loginFolder = process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config");
const uploadedLine = /claude-code: (uploaded: .*)$/;
const uploadTimeoutMs = 60_000;
const longestSummary = 4000;

export const summaryStart =
  "This is a summary that the agent wrote for this pull request. It is not the conversation.";
export const summaryParts = [
  "Intent",
  "Reasons",
  "Decisions",
  "Ruled out",
  "Changes",
  "Specification",
  "Verified",
  "Not verified",
  "Look at",
  "Follow-ups",
];

export function summaryProblems(
  summary: string,
  environment: NodeJS.ProcessEnv = process.env,
): string[] {
  const parts = summary
    .split(/^## /m)
    .slice(1)
    .map((part) => part.split("\n"));
  const missing = summaryParts.filter(
    (name) =>
      !parts.some(([title = "", ...lines]) => title.trim() === name && lines.join("").trim()),
  );
  return [
    ...missing.map(
      (name) => `It has no text under "## ${name}". Write "None." when there is none.`,
    ),
    ...(summary.length > longestSummary
      ? [`It has ${summary.length} characters. Keep it to ${longestSummary}.`]
      : []),
    ...privateTextKinds(summary, environment).map((kind) => `It holds ${kind}. Take it out.`),
  ];
}

function sessionOf(branch: string): string {
  const hash = createHash("sha256").update(branch).digest("hex");
  return hash.replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, "$1-$2-4$3-8$4-$5");
}

export function uploadSummary(branch: string, summary: string): string {
  const problems = summaryProblems(summary);
  if (problems.length > 0) throw new Error(problems.join("\n"));
  const folder = mkdtempSync(join(tmpdir(), "osechi-summary-"));
  try {
    const session = sessionOf(branch);
    const transcript = join(folder, `${session}.jsonl`);
    const text = `${summaryStart}\n\n${summary}`;
    const message = { role: "assistant", content: [{ type: "text", text }] };
    const timestamp = new Date().toISOString();
    const line = { type: "assistant", uuid: session, sessionId: session, timestamp, message };
    writeFileSync(transcript, `${JSON.stringify(line)}\n`);

    const checkout = join(folder, "checkout");
    const config = join(folder, "config", "src");
    const log = join(config, "upload.log");
    mkdirSync(config, { recursive: true });
    writeFileSync(join(config, "config.json"), JSON.stringify({ hosts: [forge] }));
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
    );
    gitRun(["init", "--quiet", `--initial-branch=${branch}`, checkout], { env });
    const run = spawnSync(
      "src",
      ["transcripts", "upload", "--agent", "claude-code", "--foreground"],
      {
        encoding: "utf8",
        timeout: uploadTimeoutMs,
        env: {
          ...env,
          XDG_CONFIG_HOME: join(folder, "config"),
          GIT_CONFIG_COUNT: "2",
          GIT_CONFIG_KEY_0: helperKey,
          GIT_CONFIG_VALUE_0: "",
          GIT_CONFIG_KEY_1: helperKey,
          GIT_CONFIG_VALUE_1: `!XDG_CONFIG_HOME='${loginFolder}' src auth git-credential`,
        },
        input: JSON.stringify({
          hook_event_name: "PostToolUse",
          session_id: session,
          transcript_path: transcript,
          cwd: checkout,
          tool_name: "Bash",
          tool_input: { command: `git push ${repository} ${branch}` },
        }),
      },
    );
    if (run.error !== undefined) throw new Error(`src did not finish: ${run.error.message}`);
    const logged = existsSync(log) ? readFileSync(log, "utf8").trim() : "";
    const uploaded = uploadedLine.exec(logged)?.[1];
    if (uploaded === undefined) {
      throw new Error(logged || run.stderr.trim() || `src exited ${run.status}`);
    }
    return uploaded;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: { branch: { type: "string" }, file: { type: "string" } },
  });
  try {
    const { branch, file } = values;
    if (branch === undefined || file === undefined) {
      throw new Error("Give --branch <branch> --file <summary>.");
    }
    console.log(`Summary of ${branch}: ${uploadSummary(branch, readFileSync(file, "utf8"))}`);
  } catch (error) {
    console.error(
      `SUMMARY NOT UPLOADED. ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  }
}
