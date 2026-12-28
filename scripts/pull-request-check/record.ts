import { createHash } from "node:crypto";
import { stripVTControlCharacters } from "node:util";
import { field } from "#/scripts/github-api.ts";
import { type Check, type CheckId, onlyOnSource } from "#/scripts/pull-request-check/plan.ts";

type SeenTest = {
  readonly file: string;
  readonly name: string;
  readonly besideAnError?: true;
} & ({ readonly state: "passed" | "skipped" } | { readonly state: "failed"; readonly why: string });

type FailedTest = Extract<SeenTest, { state: "failed" }>;

export type KnownRed = Pick<FailedTest, "file" | "name" | "why"> & { readonly check: CheckId };

export type Seen = {
  readonly check: Check;
  readonly exit: number | undefined;
  readonly tests: readonly SeenTest[];
  readonly passedBefore?: readonly string[];
};

type Passed = {
  readonly id: CheckId;
  readonly files: number;
  readonly digest: string;
};

export type PullRequestRecord = {
  readonly head: string;
  readonly base: string;
  readonly branchedAt: string;
  readonly checks: readonly Passed[];
  readonly redOnBase: readonly KnownRed[];
};

export type Checkout = { readonly head: string; readonly dirty: readonly string[] };

type Made =
  | { readonly kind: "record"; readonly record: PullRequestRecord }
  | { readonly kind: "refused"; readonly reasons: readonly string[] };

const sha = /^[0-9a-f]{40}$/;
const branchName = /^\w[^\s~^:?*[\\]*$/;
const digestText = /^[0-9a-f]{16}$/;

function digestOf(files: readonly string[]): string {
  return createHash("sha256").update(files.toSorted().join("\n")).digest("hex").slice(0, 16);
}

const stackLine = /^\s*(?:at |❯ )/;
const changesWithEachRun =
  /(?<=(?:localhost|127\.0\.0\.1):)\d+|\b\d+(?:\.\d+)?\s?m?s\b|(?<=[?&]\w+=)\d+/g;

export function whyIn(messages: readonly string[], root: string): string {
  const said = messages.map((message) =>
    stripVTControlCharacters(message)
      .replaceAll(root, "")
      .split("\n")
      .filter((line) => !stackLine.test(line))
      .join("\n")
      .replaceAll(changesWithEachRun, ""),
  );
  return digestOf([...new Set(said)]);
}

export function isBranchName(name: string): boolean {
  return branchName.test(name);
}

function timesIn(
  tests: readonly Pick<FailedTest, "file" | "name" | "why">[],
  test: FailedTest,
): number {
  return tests.filter(
    ({ file, name, why }) => file === test.file && name === test.name && why === test.why,
  ).length;
}

export function problemsOf(
  { check, exit, tests, passedBefore = [] }: Seen,
  known: readonly KnownRed[] = [],
): string[] {
  const allFailed = tests.filter((test) => test.state === "failed");
  const knownHere = known.filter((each) => each.check === check.id);
  const failed = new Set(
    allFailed
      .filter((test) => timesIn(allFailed, test) > timesIn(knownHere, test))
      .map(({ file }) => file),
  );
  const ran = new Set([...tests.map(({ file }) => file), ...passedBefore]);
  return [
    ...[...failed].map((file) =>
      knownHere.some((each) => each.file === file)
        ? `${check.id}: ${file} failed more often, or with another message, than on the base.`
        : `${check.id}: ${file} failed.`,
    ),
    ...check.files
      .filter((file) => !ran.has(file))
      .map((file) => `${check.id}: ${file} did not run.`),
    ...(exit !== 0 && allFailed.length === 0
      ? [`${check.id}: the command ended with ${exit}.`]
      : []),
    ...(tests.length > 0 &&
    passedBefore.length === 0 &&
    tests.every(({ state }) => state === "skipped")
      ? [`${check.id}: every test was skipped.`]
      : []),
  ];
}

export function filesPassedIn({ check, exit, tests }: Seen): string[] {
  const failed = new Set(tests.flatMap(({ file, state }) => (state === "failed" ? [file] : [])));
  const erred = new Set(tests.flatMap(({ file, besideAnError }) => (besideAnError ? [file] : [])));
  const passed = new Set(tests.flatMap(({ file, state }) => (state === "passed" ? [file] : [])));
  const everyRedIsListed = [...failed].every((file) => check.files.includes(file));
  return everyRedIsListed && (exit === 0 || failed.size > 0)
    ? check.files.filter((file) => passed.has(file) && !failed.has(file) && !erred.has(file))
    : [];
}

function passedOf({ id, files }: Check): Passed {
  return { id, files: files.length, digest: digestOf(files) };
}

export function dirtyProblems({ dirty }: Checkout): string[] {
  return dirty.length === 0
    ? []
    : [
        `Commit or remove these files first, because the record names a commit: ${dirty.join(", ")}.`,
      ];
}

export function recordOf(run: {
  readonly before: Checkout;
  readonly after: Checkout;
  readonly base: string;
  readonly branchedAt: string;
  readonly seen: readonly Seen[];
  readonly redOnBase: readonly KnownRed[];
}): Made {
  const { before, after, base, branchedAt, seen, redOnBase } = run;
  const reasons = [
    ...dirtyProblems(after),
    ...(before.head === after.head ? [] : ["The commit changed while the checks ran."]),
    ...seen.flatMap((each) => problemsOf(each, redOnBase)),
  ];
  return reasons.length > 0
    ? { kind: "refused", reasons }
    : {
        kind: "record",
        record: {
          head: before.head,
          base,
          branchedAt,
          checks: seen.map(({ check }) => passedOf(check)),
          redOnBase,
        },
      };
}

function isPassed(value: unknown): value is Passed {
  return (
    typeof field(value, "id") === "string" &&
    Number.isInteger(field(value, "files")) &&
    digestText.test(String(field(value, "digest")))
  );
}

function isKnownRed(value: unknown): value is KnownRed {
  return ["check", "file", "name", "why"].every((key) => typeof field(value, key) === "string");
}

export function recordIn(text: string): PullRequestRecord | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  const checks = field(value, "checks");
  const redOnBase = field(value, "redOnBase");
  return sha.test(String(field(value, "head"))) &&
    isBranchName(String(field(value, "base"))) &&
    sha.test(String(field(value, "branchedAt"))) &&
    Array.isArray(checks) &&
    checks.every(isPassed) &&
    Array.isArray(redOnBase) &&
    redOnBase.every(isKnownRed)
    ? (value as PullRequestRecord)
    : undefined;
}

export function recordProblems(
  record: PullRequestRecord,
  {
    head,
    plan,
    changed,
  }: {
    readonly head: string;
    readonly plan: readonly Check[];
    readonly changed: readonly string[];
  },
): string[] {
  if (record.head !== head) return [`The record is of ${record.head}, but this run is of ${head}.`];
  const excused = record.redOnBase.filter(({ file }) => changed.includes(file));
  if (excused.length > 0)
    return excused.map(({ file }) => `${file}: this branch changes it, so it cannot be left red.`);
  return plan.flatMap(({ id, files }) => {
    if (id === onlyOnSource) return [];
    const passed = record.checks.find((each) => each.id === id);
    if (passed === undefined) return [`${id}: the record does not hold it.`];
    if (passed.digest !== digestOf(files))
      return [
        `${id}: the record covers ${passed.files} other files, not the ${files.length} needed.`,
      ];
    return [];
  });
}
