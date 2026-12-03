import { fixesWithoutATest } from "#/scripts/fixes-carry-tests.ts";
import { sessionTrailerKey } from "#/scripts/git.ts";
import { carriesTheSession, claudeCode, missingSessionTrailer } from "#/scripts/session-trailer.ts";

type PendingCommit = {
  subject: string;
  committerEmail: string;
  isMerge: boolean;
  stagedFiles: readonly string[];
  sessions: readonly string[];
};

const scissorsLine = /^\S+ -{24,} >8 -{24,}[ \t]*\r?$/m;
const trailerPrefix = `${sessionTrailerKey.toLowerCase()}:`;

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

export function commitMessageProblems(pending: PendingCommit): string[] {
  const fixProblems = pending.isMerge
    ? []
    : fixesWithoutATest([
        { sha: "staged", subject: pending.subject, files: [...pending.stagedFiles] },
      ]);
  const trailerProblems =
    pending.committerEmail === claudeCode.committerEmail && !carriesTheSession(pending.sessions)
      ? [missingSessionTrailer("staged", pending.subject)]
      : [];
  return [...fixProblems, ...trailerProblems];
}
