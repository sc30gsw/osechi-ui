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
const maskedTimeout = "#";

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

function timeoutsOn(line: string): { key: string; value: number }[] {
  return [...line.matchAll(numericSetting)].flatMap(([, , key = "", value = ""]) =>
    timeoutKey.test(key) ? [{ key, value: valueOf(value) }] : [],
  );
}

function masked(line: string): string {
  return line.replaceAll(numericSetting, (setting: string, _quote, key: string, value: string) =>
    timeoutKey.test(key) ? `${setting.slice(0, -value.length)}${maskedTimeout}` : setting,
  );
}

function placed(lines: readonly string[]): { line: string; place: string }[] {
  const owners: { indent: number; text: string }[] = [];
  return lines.flatMap((line) => {
    if (line.trim() === "") return [];
    const indent = line.length - line.trimStart().length;
    while ((owners.at(-1)?.indent ?? -1) >= indent) owners.pop();
    const text = masked(line);
    const place = [...owners.map((owner) => owner.text), text].join("\n");
    owners.push({ indent, text });
    return [{ line, place }];
  });
}

export function raisedTimeouts(diff: string): RaisedTimeout[] {
  const raised = new Map<string, RaisedTimeout>();
  for (const { file, removed, added } of hunksOf(diff)) {
    const before = new Map(
      placed(removed).map(({ line, place }) => [place, timeoutsOn(line).map(({ value }) => value)]),
    );
    for (const { line, place } of placed(added)) {
      for (const [at, { key, value: to }] of timeoutsOn(line).entries()) {
        const from = before.get(place)?.[at];
        const named = `${file}\0${key}`;
        if (from !== undefined && to > from && !raised.has(named)) {
          raised.set(named, { file, key, from, to });
        }
      }
    }
  }
  return [...raised.values()];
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
