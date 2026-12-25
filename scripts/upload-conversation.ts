import { spawnSync } from "node:child_process";
import {
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { parseArgs } from "node:util";
import { gitRun, pushesIn } from "#/scripts/git.ts";

const forge = "https://source.tanstack.com";
const repository = `${forge}/@sc30gsw/osechi-ui.git`;
const thisRepository =
  /(?:github\.com[:/]|source\.tanstack\.com\/@?)sc30gsw\/osechi-ui(?:\.git)?\/?$/;
const branchRef = "refs/heads/";
const emailAddress = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi;
const uploadTimeoutMs = 60_000;
const outsideAnyRepository = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
);

const { values, positionals } = parseArgs({
  options: { branch: { type: "string", multiple: true } },
  allowPositionals: true,
});

function pushedBranches(): string[] {
  if (!thisRepository.test(positionals[0] ?? "")) return [];
  return pushesIn(readFileSync(0, "utf8"))
    .map(({ remoteRef }) => remoteRef)
    .filter((ref) => ref.startsWith(branchRef) && ref !== `${branchRef}main`)
    .map((ref) => ref.slice(branchRef.length));
}

function turnedOff(): boolean {
  const set = gitRun(["config", "--get", "--type=bool", "osechi.uploadConversation"]);
  return process.env.SRC_TRANSCRIPTS === "0" || set.stdout.trim() === "false";
}

function transcriptOf(session: string): string | undefined {
  const config = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
  return globSync(join(config, "projects", "*", `${session}.jsonl`))[0];
}

function withoutAddresses(text: string): string {
  return text.replaceAll(emailAddress, "[email]");
}

function lineWithoutAddresses(line: string): string {
  try {
    return JSON.stringify(
      JSON.parse(line, (_, value: unknown) =>
        typeof value === "string" ? withoutAddresses(value) : value,
      ),
    );
  } catch {
    return withoutAddresses(line);
  }
}

function copyWithoutAddresses(transcript: string, folder: string): string {
  const source = dirname(transcript);
  const files = [transcript, ...globSync(join(transcript.slice(0, -".jsonl".length), "**/*.*"))];
  for (const file of files.filter((each) => statSync(each).isFile())) {
    const copy = join(folder, relative(source, file));
    mkdirSync(dirname(copy), { recursive: true });
    const text = readFileSync(file, "utf8");
    writeFileSync(
      copy,
      file.endsWith(".jsonl")
        ? text.split("\n").map(lineWithoutAddresses).join("\n")
        : withoutAddresses(text),
    );
  }
  return join(folder, relative(source, transcript));
}

function uploadResult(session: string, transcript: string, branch: string): string {
  const folder = mkdtempSync(join(tmpdir(), "osechi-conversation-"));
  try {
    const checkout = join(folder, "checkout");
    const config = join(folder, "config", "src");
    mkdirSync(config, { recursive: true });
    writeFileSync(join(config, "config.json"), JSON.stringify({ hosts: [forge] }));
    gitRun(["init", "--quiet", `--initial-branch=${branch}`, checkout], {
      env: outsideAnyRepository,
    });
    const run = spawnSync(
      "src",
      ["transcripts", "upload", "--agent", "claude-code", "--foreground"],
      {
        encoding: "utf8",
        timeout: uploadTimeoutMs,
        env: {
          ...outsideAnyRepository,
          XDG_CONFIG_HOME: join(folder, "config"),
          GIT_CONFIG_COUNT: "1",
          GIT_CONFIG_KEY_0: `credential.${forge}.helper`,
          GIT_CONFIG_VALUE_0: "!src auth git-credential",
        },
        input: JSON.stringify({
          hook_event_name: "PostToolUse",
          session_id: session,
          transcript_path: copyWithoutAddresses(transcript, join(folder, "conversation")),
          cwd: checkout,
          tool_name: "Bash",
          tool_input: { command: `git push ${repository} ${branch}` },
        }),
      },
    );
    if (run.error !== undefined) return `src did not run: ${run.error.message}`;
    return readFileSync(join(config, "upload.log"), "utf8").trim().split("\n").at(-1) ?? "";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const session = process.env.CLAUDE_CODE_SESSION_ID;
const branches = values.branch ?? pushedBranches();
if (process.env.CLAUDE_CODE_REMOTE === "true" && session !== undefined) {
  const transcript = transcriptOf(session);
  for (const branch of branches) {
    if (turnedOff()) {
      console.error(`Conversation of ${branch}: not uploaded, since uploads are turned off here.`);
      continue;
    }
    const result =
      transcript === undefined
        ? `no transcript of the session ${session}`
        : uploadResult(session, transcript, branch);
    console.error(
      result.includes("uploaded: ")
        ? `Conversation of ${branch}: ${result}`
        : `CONVERSATION NOT UPLOADED for ${branch}: ${result}`,
    );
  }
}
