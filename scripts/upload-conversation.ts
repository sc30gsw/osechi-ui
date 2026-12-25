import { spawnSync } from "node:child_process";
import {
  existsSync,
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
import {
  jsonLineWithoutPrivateText,
  privateTextIn,
  withoutPrivateText,
} from "#/scripts/private-text.ts";

const forge = "https://source.tanstack.com";
const project = "sc30gsw/osechi-ui";
const repository = `${forge}/@${project}.git`;
const thisRepository =
  /(?:github\.com[:/]|source\.tanstack\.com\/@?)sc30gsw\/osechi-ui(?:\.git)?\/?$/;
const helperKey = `credential.${forge}.helper`;
const sourcesOwnHook = /"transcripts",?\s*"upload"/;
const branchRef = "refs/heads/";
const transcriptEnding = ".jsonl";
const uploadedLine = /claude-code: (uploaded: .*)$/;
const tooLarge = /the transcript is too large/;
const uploadTimeoutMs = 60_000;
const claudeFolder = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
const loginFolder = process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config");
const outsideAnyRepository = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
);

type Upload = { uploaded: boolean; said: string };

type Pushed = { branch: string; from: string };

function branchOf(ref: string): string {
  return ref.startsWith(branchRef) ? ref.slice(branchRef.length) : "";
}

function pushedBranches(url: string | undefined): Pushed[] {
  if (!thisRepository.test(url ?? "")) return [];
  return pushesIn(readFileSync(0, "utf8"))
    .map(({ localRef, remoteRef }) => ({ branch: branchOf(remoteRef), from: branchOf(localRef) }))
    .filter(({ branch }) => branch !== "" && branch !== "main");
}

function isOff(key: string): boolean {
  const { status, stdout } = gitRun(["config", "--get", "--type=bool", key]);
  const unset = status === 1;
  return !unset && stdout.trim() !== "true";
}

function turnedOff({ branch, from }: Pushed): boolean {
  const checkedOut = gitRun(["branch", "--show-current"]).stdout.trim();
  return (
    process.env.SRC_TRANSCRIPTS === "0" ||
    isOff("osechi.uploadConversation") ||
    [branch, from, checkedOut].some((name) => isOff(`branch.${name}.srcTranscripts`))
  );
}

function transcriptOf(session: string): string {
  const [transcript] = globSync(
    join(claudeFolder, "projects", "*", `${session}${transcriptEnding}`),
  );
  if (transcript === undefined) throw new Error(`there is no transcript of session ${session}`);
  return transcript;
}

function besideOf(transcript: string): string {
  return transcript.slice(0, -transcriptEnding.length);
}

function copyWithoutPrivateText(transcript: string, folder: string): string {
  const privateText = privateTextIn(process.env);
  const source = dirname(transcript);
  const besides = globSync(join(besideOf(transcript), "**", "*"));
  for (const file of [transcript, ...besides]) {
    if (!statSync(file).isFile()) continue;
    const text = readFileSync(file, "utf8");
    const kept = file.endsWith(transcriptEnding)
      ? text
          .split("\n")
          .map((line) => jsonLineWithoutPrivateText(line, privateText))
          .join("\n")
      : withoutPrivateText(text, privateText);
    if (kept.search(privateText) !== -1) {
      throw new Error(`private text is still in the copy of ${relative(source, file)}`);
    }
    const copy = join(folder, relative(source, file));
    mkdirSync(dirname(copy), { recursive: true });
    writeFileSync(copy, kept);
  }
  return join(folder, relative(source, transcript));
}

function pushEvent(session: string, transcript: string, checkout: string, branch: string) {
  return {
    hook_event_name: "PostToolUse",
    session_id: session,
    transcript_path: transcript,
    cwd: checkout,
    tool_name: "Bash",
    tool_input: { command: `git push ${repository} ${branch}` },
  };
}

function uploadFor(branch: string, session: string, transcript: string, folder: string): Upload {
  const checkout = join(folder, "checkout");
  const config = join(folder, "config", "src");
  const log = join(config, "upload.log");
  rmSync(checkout, { recursive: true, force: true });
  rmSync(log, { force: true });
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
        GIT_CONFIG_COUNT: "2",
        GIT_CONFIG_KEY_0: helperKey,
        GIT_CONFIG_VALUE_0: "",
        GIT_CONFIG_KEY_1: helperKey,
        GIT_CONFIG_VALUE_1: `!XDG_CONFIG_HOME='${loginFolder}' src auth git-credential`,
      },
      input: JSON.stringify(pushEvent(session, transcript, checkout, branch)),
    },
  );
  if (run.error !== undefined) {
    return { uploaded: false, said: `src did not finish: ${run.error.message}` };
  }
  const logged = existsSync(log) ? readFileSync(log, "utf8").trim() : "";
  const uploaded = uploadedLine.exec(logged)?.[1];
  if (uploaded !== undefined) return { uploaded: true, said: uploaded };
  return { uploaded: false, said: logged || run.stderr.trim() || `src exited ${run.status}` };
}

function sendsUnfiltered(): boolean {
  const settings = join(claudeFolder, "settings.json");
  return existsSync(settings) && sourcesOwnHook.test(readFileSync(settings, "utf8"));
}

function askSource(args: readonly string[]): string {
  const { error, status, stdout, stderr } = spawnSync("src", [...args, "-R", project], {
    encoding: "utf8",
    timeout: uploadTimeoutMs,
    env: outsideAnyRepository,
  });
  if (error !== undefined) throw new Error(`src did not finish: ${error.message}`);
  if (status !== 0) throw new Error(stderr.trim() || `src exited ${status}`);
  return stdout.trim();
}

function openPullRequest(branch: string): string {
  const found = askSource(["pr", "list", "--state=open", `--head=${branch}`, "--json=number"]);
  return found.match(/\d+/)?.[0] ?? "";
}

function reportMissing(branch: string): void {
  try {
    const pullRequest = openPullRequest(branch);
    if (pullRequest === "" || askSource(["transcripts", "list", pullRequest]) !== "") return;
    console.error(
      `PULL REQUEST ${pullRequest} HAS NO CONVERSATION. When it was opened on GitHub from a branch that Source did not have, no upload attaches to it.`,
    );
  } catch (error) {
    console.error(
      `It is not known whether a pull request of ${branch} has the conversation: ${reasonOf(error)}`,
    );
  }
}

function hasOpenPullRequest(branch: string): boolean {
  try {
    return openPullRequest(branch) !== "";
  } catch {
    return false;
  }
}

function uploadAtPush(branches: readonly string[]): void {
  const opened = branches.filter(hasOpenPullRequest);
  for (const branch of opened) {
    console.error(
      `Conversation of ${branch}: not uploaded, since its pull request is open and each upload pays for a new Intent. If a later decision belongs in it, run node scripts/upload-conversation.ts --branch ${branch} once, before the merge.`,
    );
    reportMissing(branch);
  }
  uploadAll(branches.filter((branch) => !opened.includes(branch)));
}

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function report(branch: string, { uploaded, said }: Upload): void {
  const start = uploaded ? "Conversation of" : "CONVERSATION NOT UPLOADED for";
  console.error(`${start} ${branch}: ${said}`);
}

function uploadAll(branches: readonly string[]): void {
  if (branches.length === 0) return;
  const folder = mkdtempSync(join(tmpdir(), "osechi-conversation-"));
  try {
    const session = process.env.CLAUDE_CODE_SESSION_ID;
    if (session === undefined) throw new Error("CLAUDE_CODE_SESSION_ID is not set");
    const transcript = copyWithoutPrivateText(transcriptOf(session), join(folder, "conversation"));
    for (const branch of branches) {
      let upload = uploadFor(branch, session, transcript, folder);
      if (tooLarge.test(upload.said)) {
        rmSync(besideOf(transcript), { recursive: true, force: true });
        const alone = uploadFor(branch, session, transcript, folder);
        upload = {
          ...alone,
          said: `${alone.said} Too large with its subagents and tool outputs, so without them.`,
        };
      }
      report(branch, upload);
    }
  } catch (error) {
    for (const branch of branches) report(branch, { uploaded: false, said: reasonOf(error) });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

function main(): void {
  if (process.env.CLAUDE_CODE_REMOTE !== "true") return;
  const { values, positionals } = parseArgs({
    options: { branch: { type: "string", multiple: true } },
    allowPositionals: true,
  });
  const pushed =
    values.branch?.map((branch) => ({ branch, from: branch })) ?? pushedBranches(positionals[0]);
  const off = pushed.filter(turnedOff);
  for (const { branch } of off) {
    console.error(`Conversation of ${branch}: not uploaded, since uploads are turned off here.`);
  }
  if (pushed.length > 0 && sendsUnfiltered()) {
    console.error(
      "SOURCE'S OWN HOOK CAN SEND THIS CONVERSATION WITH ITS PRIVATE TEXT. Run src transcripts remove, which takes that hook out.",
    );
  }
  const on = pushed.filter((each) => !off.includes(each)).map(({ branch }) => branch);
  if (values.branch === undefined) return uploadAtPush(on);
  uploadAll(on);
  for (const branch of on) reportMissing(branch);
}

try {
  main();
} catch (error) {
  console.error(`CONVERSATION NOT UPLOADED: ${reasonOf(error)}`);
}
