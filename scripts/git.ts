import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

export type Commit = {
  sha: string;
  subject: string;
  parents: readonly string[];
  committerEmail: string;
  sessions: readonly string[];
  files: readonly string[];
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
type GitOptions = {
  input?: Buffer;
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  stdio?: "pipe" | "inherit";
};

type GitRunBytes = {
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: Buffer;
  stderr: string;
};

function startedGit(
  args: readonly string[],
  { input, cwd, env = process.env, stdio = "pipe" }: GitOptions,
  encoding: "utf8" | undefined,
) {
  const run = spawnSync("git", [...signaturesHidden, ...args], {
    cwd,
    encoding,
    input,
    maxBuffer: outputBuffer,
    env: { ...env, ...untranslated },
    stdio,
  });
  if (run.error !== undefined) {
    const what =
      Reflect.get(run.error, "code") === "ENOBUFS"
        ? `printed more than the ${outputBuffer} bytes its output buffer holds`
        : `could not run: ${run.error.message}`;
    throw new Error(`git ${args.join(" ")} ${what}`, { cause: run.error });
  }
  return run;
}

export function gitRun(args: readonly string[], options: GitOptions = {}): GitRun {
  const run = startedGit(args, options, options.stdio === "inherit" ? undefined : "utf8");
  return {
    status: run.status,
    signal: run.signal,
    stdout: typeof run.stdout === "string" ? run.stdout : "",
    stderr: typeof run.stderr === "string" ? run.stderr : "",
  };
}

export function gitRunBytes(args: readonly string[], options: GitOptions = {}): GitRunBytes {
  const run = startedGit(args, options, undefined);
  return {
    status: run.status,
    signal: run.signal,
    stdout: Buffer.isBuffer(run.stdout) ? run.stdout : Buffer.alloc(0),
    stderr: Buffer.isBuffer(run.stderr) ? run.stderr.toString("utf8") : "",
  };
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

export function git(args: readonly string[], options: GitOptions = {}): string {
  const run = gitRun(args, options);
  if (run.status !== 0) throw gitFailure(args, run, { cwd: options.cwd });
  return run.stdout;
}

export function pathsIn(output: string): string[] {
  return output.split(nulByte).filter((path) => path.length > 0);
}

export function isMerge({ parents }: Pick<Commit, "parents">): boolean {
  return parents.length > 1;
}

export type Push = { localSha: string; remoteRef: string; remoteSha: string | undefined };

const pushLine = /^.* (?<localSha>\S+) (?<remoteRef>\S+) (?<remoteSha>\S+)$/;
const unsetSha = /^0+$/;

export function pushesIn(text: string): Push[] {
  return text.split("\n").flatMap((line) => {
    const { localSha = "", remoteRef = "", remoteSha = "" } = pushLine.exec(line)?.groups ?? {};
    if (localSha === "" || unsetSha.test(localSha)) return [];
    return [{ localSha, remoteRef, remoteSha: unsetSha.test(remoteSha) ? undefined : remoteSha }];
  });
}

type Hunk = { file: string; deleted: boolean; removed: string[]; added: string[] };

const sidePrefix = /^[ab]\//;
const noFile = "/dev/null";

export function hunksOf(diff: string): Hunk[] {
  const hunks: Hunk[] = [];
  let from = "";
  let file = "";
  let deleted = false;
  let inHunk = false;
  for (const line of diff.split("\n")) {
    if (line.startsWith("diff --git ")) {
      inHunk = false;
    } else if (!inHunk && line.startsWith("--- ")) {
      from = line.slice(4).replace(sidePrefix, "");
    } else if (!inHunk && line.startsWith("+++ ")) {
      const to = line.slice(4);
      deleted = to === noFile;
      file = deleted ? from : to.replace(sidePrefix, "");
    } else if (line.startsWith("@@")) {
      inHunk = true;
      hunks.push({ file, deleted, removed: [], added: [] });
    } else if (inHunk && line.startsWith("-")) {
      hunks.at(-1)?.removed.push(line.slice(1));
    } else if (inHunk && line.startsWith("+")) {
      hunks.at(-1)?.added.push(line.slice(1));
    }
  }
  return hunks;
}

type Logged = Omit<Commit, "files"> & { files: string[] };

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

function loggedIn(output: string): Logged[] {
  const logged: Logged[] = [];
  const tokens = output.split(nulByte);
  let opens = false;
  for (let index = 0; index < tokens.length; index += 1) {
    const raw = tokens[index] ?? "";
    const token: string = opens && raw.startsWith("\n") ? raw.slice(1) : raw;
    opens = token === recordStart;
    if (opens) {
      logged.push(loggedOf(tokens.slice(index + 1, index + 1 + headerFields)));
      index += headerFields;
    } else if (token !== "") {
      logged.at(-1)?.files.push(token);
    }
  }
  return logged;
}

function logOf(revisions: readonly string[], ...view: readonly string[]): Logged[] {
  return loggedIn(
    git([
      "log",
      "-z",
      "--root",
      "--no-relative",
      ...view,
      "--name-only",
      "--no-renames",
      `--format=${recordStart}%x00%H%x00%P%x00%ce%x00%s%x00%(trailers:key=${sessionTrailerKey},valueonly,unfold)`,
      ...revisions,
    ]),
  );
}

export function commitsBetween(
  base: string,
  head: string,
  ...leftOut: readonly string[]
): Commit[] {
  const revisions = [`${base}..${head}`, ...leftOut.map((ref) => `^${ref}`)];
  const logged = logOf(revisions, "--cc");
  const remerged = logged.some(({ parents }) => parents.length === 2)
    ? logOf(revisions, "--remerge-diff", "--merges", "--max-parents=2")
    : [];
  const remergedFiles = new Map(remerged.map(({ sha, files }) => [sha, files]));
  return logged.map((commit) => ({
    ...commit,
    files: remergedFiles.get(commit.sha) ?? commit.files,
  }));
}

export function sharedGitFolder(cwd: string): string {
  return resolve(cwd, git(["rev-parse", "--git-common-dir"], { cwd }).trim());
}
