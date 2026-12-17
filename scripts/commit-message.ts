import { fixesFailsFirstCannotCredit, fixesWithoutATest } from "#/scripts/fixes-carry-tests.ts";
import { hunksOf, sessionTrailerKey } from "#/scripts/git.ts";
import { carriesTheSession, claudeCode, missingSessionTrailer } from "#/scripts/session-trailer.ts";

type PendingCommit = {
  subject: string;
  message: string;
  diff: string;
  committerEmail: string;
  isMerge: boolean;
  stagedFiles: readonly string[];
  sessions: readonly string[];
};

type ChangedCommit = { sha: string; subject: string; message: string; diff: string };

type RaisedTimeout = { file: string; key: string; from: number; to: number };

const scissorsLine = /^\S+ -{24,} >8 -{24,}[ \t]*\r?$/m;
const trailerPrefix = `${sessionTrailerKey.toLowerCase()}:`;
const numericSetting =
  /(["']?)([A-Za-z_$][\w$-]*)\1\s*[:=]\s*(\d[\d_]*(?:\.\d+)?(?:\s*\*\s*\d[\d_]*(?:\.\d+)?)*)/g;
const timeoutKey = /^(?:timeout-minutes|[\w$]*[tT]imeout(?:Ms)?)$/;
const measuredLine =
  /^Measured:.*\d\s*(?:ms|s|sec|seconds?|min|minutes?|h|hours?|%)(?![\p{L}\p{N}])/imu;
const measuredExample = "Measured: 612 s on a 4-core runner";

export function aboveScissors(message: string): string {
  const cut = scissorsLine.exec(message);
  return cut === null ? message : message.slice(0, cut.index);
}

export function subjectOf(cleanedMessage: string): string {
  const first = cleanedMessage
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  return first ?? "";
}

export function parseSessionTrailers(parsedTrailers: string): string[] {
  return parsedTrailers
    .split(/\r?\n/)
    .filter((line) => line.toLowerCase().startsWith(trailerPrefix))
    .map((line) => line.slice(trailerPrefix.length).trim())
    .filter((value) => value.length > 0);
}

export function committerEmailFromIdent(ident: string): string {
  const match = /<([^<>]+)>/.exec(ident);
  return match?.[1] ?? "";
}

function valueOf(expression: string): number {
  return expression
    .split("*")
    .map((factor) => Number(factor.trim().replaceAll("_", "")))
    .reduce((product, factor) => product * factor, 1);
}

function timeoutsIn(lines: readonly string[]): Map<string, number[]> {
  const found = new Map<string, number[]>();
  for (const line of lines) {
    for (const [, , key = "", value = ""] of line.matchAll(numericSetting)) {
      if (timeoutKey.test(key)) found.set(key, [...(found.get(key) ?? []), valueOf(value)]);
    }
  }
  return found;
}

export function raisedTimeouts(diff: string): RaisedTimeout[] {
  return hunksOf(diff).flatMap(({ file, removed, added }) => {
    const before = timeoutsIn(removed);
    return [...timeoutsIn(added)].flatMap(([key, values]) =>
      values.flatMap((to, at) => {
        const from = before.get(key)?.[at];
        return from !== undefined && to > from ? [{ file, key, from, to }] : [];
      }),
    );
  });
}

export function unmeasuredTimeoutProblems({
  sha,
  subject,
  message,
  diff,
}: ChangedCommit): string[] {
  if (measuredLine.test(message)) return [];
  return raisedTimeouts(diff).map(
    ({ file, key, from, to }) =>
      `${sha.slice(0, 7)} "${subject}" raises ${key} from ${from} to ${to} in ${file} with no measurement. Measure what fills the wait and give it in the message as a line such as "${measuredExample}", or keep the limit and fix what makes the run slow.`,
  );
}

export function commitMessageProblems(pending: PendingCommit): string[] {
  const staged = { sha: "staged", ...pending, files: pending.stagedFiles };
  const commitProblems = pending.isMerge
    ? []
    : [
        ...fixesWithoutATest([staged]),
        ...fixesFailsFirstCannotCredit([staged]),
        ...unmeasuredTimeoutProblems(staged),
      ];
  const trailerProblems =
    pending.committerEmail === claudeCode.committerEmail && !carriesTheSession(pending.sessions)
      ? [missingSessionTrailer("staged", pending.subject)]
      : [];
  return [...commitProblems, ...trailerProblems];
}
