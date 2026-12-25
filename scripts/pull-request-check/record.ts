import { createHash } from "node:crypto";
import { type Check, type CheckId, repeatedOnSource } from "#/scripts/pull-request-check/plan.ts";

type SeenTest = {
  readonly file: string;
  readonly name: string;
  readonly state: "passed" | "failed" | "skipped";
};

export type KnownRed = Pick<SeenTest, "file" | "name">;

export type Seen = {
  readonly check: Check;
  readonly exit: number | undefined;
  readonly tests: readonly SeenTest[];
};

type Passed = {
  readonly id: CheckId;
  readonly files: number;
  readonly digest: string;
  readonly passed: number;
};

export type PullRequestRecord = {
  readonly head: string;
  readonly base: string;
  readonly checks: readonly Passed[];
  readonly redOnBase: readonly KnownRed[];
};

export type Checkout = { readonly head: string; readonly dirty: readonly string[] };

type Made =
  | { readonly kind: "record"; readonly record: PullRequestRecord }
  | { readonly kind: "refused"; readonly reasons: readonly string[] };

const sha = /^[0-9a-f]{40}$/;
const branchName = /^\w[\w./-]*$/;
const digestText = /^[0-9a-f]{16}$/;

function digestOf(files: readonly string[]): string {
  return createHash("sha256").update(files.toSorted().join("\n")).digest("hex").slice(0, 16);
}

function isIn(known: readonly KnownRed[], { file, name }: KnownRed): boolean {
  return known.some((each) => each.file === file && each.name === name);
}

export function problemsOf(
  { check, exit, tests }: Seen,
  known: readonly KnownRed[] = [],
): string[] {
  const allFailed = tests.filter(({ state }) => state === "failed");
  const failed = new Set(allFailed.filter((test) => !isIn(known, test)).map(({ file }) => file));
  const ran = new Set(tests.map(({ file }) => file));
  return [
    ...[...failed].map((file) => `${check.id}: ${file} failed.`),
    ...check.files
      .filter((file) => !ran.has(file))
      .map((file) => `${check.id}: ${file} did not run.`),
    ...(exit !== 0 && allFailed.length === 0
      ? [`${check.id}: the command ended with ${exit}.`]
      : []),
  ];
}

function passedOf({ check, tests }: Seen): Passed {
  return {
    id: check.id,
    files: check.files.length,
    digest: digestOf(check.files),
    passed: tests.filter(({ state }) => state === "passed").length,
  };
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
  readonly plan: readonly Check[];
  readonly seen: readonly Seen[];
  readonly redOnBase: readonly KnownRed[];
}): Made {
  const { before, after, base, plan, seen, redOnBase } = run;
  const ran = new Set(seen.map(({ check }) => check.id));
  const failed = seen.flatMap((each) => problemsOf(each, redOnBase));
  const reasons = [
    ...dirtyProblems(before),
    ...dirtyProblems(after),
    ...(before.head === after.head ? [] : ["The commit changed while the checks ran."]),
    ...(failed.length > 0
      ? failed
      : plan.filter(({ id }) => !ran.has(id)).map(({ id }) => `${id}: it did not run.`)),
  ];
  return reasons.length > 0
    ? { kind: "refused", reasons: [...new Set(reasons)] }
    : {
        kind: "record",
        record: { head: before.head, base, checks: seen.map(passedOf), redOnBase },
      };
}

function fieldOf(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

function isPassed(value: unknown): value is Passed {
  return (
    typeof fieldOf(value, "id") === "string" &&
    Number.isInteger(fieldOf(value, "files")) &&
    digestText.test(String(fieldOf(value, "digest"))) &&
    Number.isInteger(fieldOf(value, "passed"))
  );
}

export function recordIn(text: string): PullRequestRecord | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  const checks = fieldOf(value, "checks");
  return sha.test(String(fieldOf(value, "head"))) &&
    branchName.test(String(fieldOf(value, "base"))) &&
    Array.isArray(checks) &&
    checks.every(isPassed) &&
    Array.isArray(fieldOf(value, "redOnBase"))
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
    const passed = record.checks.find((each) => each.id === id);
    if (passed === undefined) return [`${id}: the record does not hold it.`];
    if (passed.digest !== digestOf(files))
      return [
        `${id}: the record covers ${passed.files} other files, not the ${files.length} needed.`,
      ];
    const isExcused = (file: string) => record.redOnBase.some((known) => known.file === file);
    if (passed.passed === 0 && !files.every(isExcused))
      return [`${id}: the record counts no passed test.`];
    return [];
  });
}

export function repeatProblems(
  record: PullRequestRecord,
  plan: readonly Check[],
  repeats: readonly Seen[],
): string[] {
  return plan
    .filter(({ id }) => repeatedOnSource.has(id))
    .flatMap(({ id }) => {
      const seen = repeats.find(({ check }) => check.id === id);
      if (seen === undefined) return [`${id}: Source did not repeat it.`];
      const problems = problemsOf(seen, record.redOnBase);
      if (problems.length > 0) return problems;
      const claimed = record.checks.find((each) => each.id === id)?.passed;
      const counted = passedOf(seen).passed;
      return claimed === counted
        ? []
        : [`${id}: the record counts ${claimed} passed tests, but Source counted ${counted}.`];
    });
}
