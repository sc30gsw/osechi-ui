import { posix } from "node:path";
import type { ObservedTest } from "#/scripts/skill-checks.ts";

type ReportError = {
  readonly code: string;
  readonly message: string;
};

type ReportAttempt = {
  readonly durationMs: number;
  readonly error?: ReportError;
  readonly secondaryErrors: readonly ReportError[];
};

type ReportResult = {
  readonly kind: string;
  readonly selected: boolean;
  readonly file: string;
  readonly titlePath: readonly string[];
  readonly status: string;
  readonly attempts: readonly ReportAttempt[];
};

function isRecord(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

function isReportError(value: unknown): value is ReportError {
  return (
    isRecord(value) &&
    typeof Reflect.get(value, "code") === "string" &&
    typeof Reflect.get(value, "message") === "string"
  );
}

function isReportAttempt(value: unknown): value is ReportAttempt {
  if (!isRecord(value)) return false;
  const error: unknown = Reflect.get(value, "error");
  const secondaryErrors: unknown = Reflect.get(value, "secondaryErrors");
  return (
    typeof Reflect.get(value, "durationMs") === "number" &&
    (error === undefined || isReportError(error)) &&
    Array.isArray(secondaryErrors) &&
    secondaryErrors.every(isReportError)
  );
}

function isReportResult(value: unknown): value is ReportResult {
  if (!isRecord(value)) return false;
  const titlePath: unknown = Reflect.get(value, "titlePath");
  const attempts: unknown = Reflect.get(value, "attempts");
  return (
    typeof Reflect.get(value, "kind") === "string" &&
    typeof Reflect.get(value, "selected") === "boolean" &&
    typeof Reflect.get(value, "file") === "string" &&
    Array.isArray(titlePath) &&
    titlePath.every((title) => typeof title === "string") &&
    typeof Reflect.get(value, "status") === "string" &&
    Array.isArray(attempts) &&
    attempts.every(isReportAttempt)
  );
}

function stateOf(status: string): ObservedTest["state"] {
  switch (status) {
    case "passed":
    case "flaky":
      return "passed";
    case "failed":
    case "timed-out":
      return "failed";
    default:
      return "skipped";
  }
}

function observedOf(result: ReportResult, projectDirectory: string): ObservedTest {
  return {
    file: posix.join(projectDirectory, result.file),
    name: result.titlePath.join(" "),
    state: stateOf(result.status),
    messages: result.attempts.flatMap((attempt) =>
      [...(attempt.error === undefined ? [] : [attempt.error]), ...attempt.secondaryErrors].map(
        (error) => `${error.code}: ${error.message}`,
      ),
    ),
    ms: result.attempts.at(-1)?.durationMs ?? 0,
  };
}

export function observedTestsOfE2eReport(
  jsonText: string,
  projectDirectory: string,
): ObservedTest[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return [];
  }
  const run: unknown = isRecord(parsed) ? Reflect.get(parsed, "run") : undefined;
  const results: unknown = isRecord(run) ? Reflect.get(run, "results") : undefined;
  if (!Array.isArray(results)) return [];
  const errors: unknown = Reflect.get(Object(run), "errors");
  const besideAnError = Array.isArray(errors) && errors.length > 0;
  return results
    .filter(isReportResult)
    .filter((result) => result.selected && result.kind === "test")
    .map((result) => ({
      ...observedOf(result, projectDirectory),
      ...(besideAnError ? { besideAnError } : {}),
    }));
}
