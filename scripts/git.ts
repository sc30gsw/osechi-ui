import { spawnSync } from "node:child_process";

export type ChangedLines = { removed: readonly string[]; added: readonly string[] };
export type Commit = {
  sha: string;
  subject: string;
  parents: readonly string[];
  committerEmail: string;
  sessions: readonly string[];
  /** A merge of two parents lists the files its remerge diff shows, where it differs from git's own merge of them; an octopus merge lists those its combined diff shows. */
  files: readonly string[];
  linesOf: (file: string) => ChangedLines;
};

export const sessionTrailerKey = "Claude-Session";
const nulByte = "\0";
const signaturesHidden = ["-c", "log.showSignature=false"];
const outputBuffer = 64 * 1024 * 1024;
const untranslated = { LC_ALL: "C" };
const recordStart = "/";
const headerFields = 5;

export type GitRun = {
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
};
type GitOptions = { input?: Buffer; cwd?: string; env?: NodeJS.ProcessEnv };

export function gitRun(
  args: readonly string[],
  { input, cwd, env = process.env }: GitOptions = {},
): GitRun {
  const run = spawnSync("git", [...signaturesHidden, ...args], {
    cwd,
    encoding: "utf8",
    input,
    maxBuffer: outputBuffer,
    env: { ...env, ...untranslated },
  });
  if (run.error !== undefined) {
    const what =
      Reflect.get(run.error, "code") === "ENOBUFS"
        ? `printed more than the ${outputBuffer} bytes its output buffer holds`
        : `could not run: ${run.error.message}`;
    throw new Error(`git ${args.join(" ")} ${what}`, { cause: run.error });
  }
  return { status: run.status, signal: run.signal, stdout: run.stdout, stderr: run.stderr };
}

export function gitFailure(
  args: readonly string[],
  { status, signal, stdout, stderr }: GitRun,
  { cwd, expectedStatus = 0 }: { cwd?: string; expectedStatus?: number } = {},
): Error {
  const said = [stderr, stdout].map((output) => output.trim()).filter((output) => output !== "");
  return new Error(
    `git ${args.join(" ")}${cwd === undefined ? "" : ` in ${cwd}`} failed with status ${status}${signal === null ? "" : ` and signal ${signal}`}${expectedStatus === 0 ? "" : `, not ${expectedStatus}`}:\n${said.join("\n") || "it printed nothing"}`,
  );
}

export function git(args: readonly string[]): string {
  const run = gitRun(args);
  if (run.status !== 0) throw gitFailure(args, run);
  return run.stdout;
}

export function pathsIn(output: string): string[] {
  return output.split(nulByte).filter((path) => path.length > 0);
}

function changedLinesOf(sha: string, file: string): ChangedLines {
  const patch = git([
    "diff-tree",
    "-p",
    "-U0",
    "--no-renames",
    "--no-commit-id",
    "-r",
    "--root",
    sha,
    "--",
    file,
  ]).split("\n");
  const firstHunk = patch.findIndex((line) => line.startsWith("@@"));
  if (firstHunk === -1) return { removed: [], added: [] };
  const content = patch.slice(firstHunk).filter((line) => !line.startsWith("@@"));
  return {
    removed: content.filter((line) => line.startsWith("-")).map((line) => line.slice(1)),
    added: content.filter((line) => line.startsWith("+")).map((line) => line.slice(1)),
  };
}

export function isMerge({ parents }: Pick<Commit, "parents">): boolean {
  return parents.length > 1;
}

type Logged = Omit<Commit, "files" | "linesOf"> & { files: string[] };
type FileView = "--cc" | "--remerge-diff";

function loggedOf([
  sha = "",
  parents = "",
  committerEmail = "",
  subject = "",
  sessions = "",
]: readonly string[]): Logged {
  return {
    sha,
    subject,
    parents: parents.split(" ").filter((parent) => parent.length > 0),
    committerEmail,
    sessions: sessions.split("\n").filter((session) => session.length > 0),
    files: [],
  };
}

function loggedIn(output: string, view: FileView): Logged[] {
  const logged: Logged[] = [];
  const tokens = output.split(nulByte);
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    const last = logged.at(-1);
    if (token === recordStart) {
      logged.push(loggedOf(tokens.slice(index + 1, index + 1 + headerFields)));
      index += headerFields;
    } else if (last !== undefined && token !== "") {
      const opensWithNewline = last.files.length === 0 && !(view === "--cc" && isMerge(last));
      last.files.push(opensWithNewline ? token.slice(1) : token);
    }
  }
  return logged;
}

function logOf(range: string, view: FileView, ...only: readonly string[]): Logged[] {
  const output = git([
    "log",
    "-z",
    "--root",
    view,
    ...only,
    "--name-only",
    "--no-renames",
    `--format=${recordStart}%x00%H%x00%P%x00%ce%x00%s%x00%(trailers:key=${sessionTrailerKey},valueonly,unfold)`,
    range,
  ]);
  return loggedIn(output, view);
}

export function commitsBetween(base: string, head: string): Commit[] {
  const range = `${base}..${head}`;
  const remergedFiles = new Map(
    logOf(range, "--remerge-diff", "--merges", "--max-parents=2").map(({ sha, files }) => [
      sha,
      files,
    ]),
  );
  return logOf(range, "--cc").map((commit) => ({
    ...commit,
    files: remergedFiles.get(commit.sha) ?? commit.files,
    linesOf: (file: string) => changedLinesOf(commit.sha, file),
  }));
}
