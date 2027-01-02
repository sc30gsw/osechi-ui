import { createHash } from "node:crypto";
import { field } from "#/scripts/github-api.ts";
import { type Check, type CheckId, onlyOnSource } from "#/scripts/pull-request-check/plan.ts";

type SeenTest = {
  readonly file: string;
  readonly name: string;
  readonly besideAnError?: true;
} & ({ readonly state: "passed" | "skipped" } | { readonly state: "failed"; readonly why: string });

type FailedTest = Extract<SeenTest, { state: "failed" }>;

export type KnownRed = Pick<FailedTest, "file" | "name" | "why"> & { readonly check: CheckId };
type Excused = Omit<KnownRed, "why">;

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
  readonly redOnBase: readonly Excused[];
};

export type Checkout = { readonly head: string; readonly dirty: readonly string[] };

type Made =
  | { readonly kind: "record"; readonly record: PullRequestRecord }
  | { readonly kind: "refused"; readonly reasons: readonly string[] };

const sha = /^[0-9a-f]{40}$/;
const branchName = /^\w[^\s~^:?*[\\]*$/;
const digestText = /^[0-9a-f]{16}$/;

export function digestOf(parts: readonly string[]): string {
  return createHash("sha256").update(parts.toSorted().join("\n")).digest("hex").slice(0, 16);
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
    ...(exit === undefined || (exit !== 0 && allFailed.length === 0)
      ? [`${check.id}: the command ended with ${exit ?? "no exit code"}.`]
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
  const redsExplainTheExit = exit === 0 || (exit !== undefined && failed.size > 0);
  return everyRedIsListed && redsExplainTheExit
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
          redOnBase: redOnBase.map(({ check, file, name }) => ({ check, file, name })),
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

function isExcused(value: unknown): value is Excused {
  return ["check", "file", "name"].every((key) => typeof field(value, key) === "string");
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
    redOnBase.every(isExcused)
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
