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

type Owner = { indent: number; text: string };

type PlacedTimeout = {
  key: string;
  value: number;
  indent: number;
  owners: readonly Owner[];
  place: string;
};

function timeoutsIn(lines: readonly string[]): PlacedTimeout[] {
  const owners: Owner[] = [];
  return lines.flatMap((text) => {
    if (text.trim() === "") return [];
    const indent = text.length - text.trimStart().length;
    while ((owners.at(-1)?.indent ?? -1) >= indent) owners.pop();
    const above = [...owners];
    owners.push({ indent, text });
    return [...text.matchAll(numericSetting)].flatMap(
      ({ index, 1: quote = "", 2: key = "", 3: value = "" }) => {
        if (!timeoutKey.test(key)) return [];
        const keyEnd = index + quote.length + key.length;
        const place = [...above.map((owner) => owner.text), text.slice(0, keyEnd)].join("\n");
        return [{ key, value: valueOf(value), indent, owners: above, place }];
      },
    );
  });
}

function ownersAbove(timeout: PlacedTimeout, indent: number): string {
  return timeout.owners
    .filter((owner) => owner.indent < indent)
    .map((owner) => owner.text)
    .join("\n");
}

function paired(
  before: readonly PlacedTimeout[],
  after: readonly PlacedTimeout[],
): [PlacedTimeout, PlacedTimeout][] {
  const unpaired = [...before];
  const pairs: [PlacedTimeout, PlacedTimeout][] = [];
  const unplaced: PlacedTimeout[] = [];
  for (const added of after) {
    const at = unpaired.findIndex(({ place }) => place === added.place);
    const removed = at === -1 ? undefined : unpaired.splice(at, 1)[0];
    if (removed === undefined) unplaced.push(added);
    else pairs.push([removed, added]);
  }
  for (const added of unplaced) {
    const removed = before.filter(({ key }) => key === added.key);
    const [only] = removed;
    if (only === undefined || removed.length > 1) continue;
    if (after.filter(({ key }) => key === added.key).length > 1) continue;
    const indent = Math.min(only.indent, added.indent);
    if (ownersAbove(only, indent) === ownersAbove(added, indent)) pairs.push([only, added]);
  }
  return pairs;
}

export function raisedTimeouts(diff: string): RaisedTimeout[] {
  const raised = new Map<string, RaisedTimeout>();
  for (const { file, removed, added } of hunksOf(diff)) {
    for (const [{ value: from }, { key, value: to }] of paired(
      timeoutsIn(removed),
      timeoutsIn(added),
    )) {
      const named = `${file}\0${key}`;
      if (to > from && !raised.has(named)) raised.set(named, { file, key, from, to });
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
