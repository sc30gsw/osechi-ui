import { appendFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import { inspect, stripVTControlCharacters } from "node:util";
import type { Reporter, TestCase, TestModule, Vitest } from "vite-plus/test/node";
import type { ObservedTest } from "#/scripts/skill-checks.ts";

export const observedTestsVariable = "OSECHI_OBSERVED_TESTS";

type ThrownError = {
  readonly name?: string;
  readonly message: string;
  readonly stack?: string;
  readonly diff?: unknown;
  readonly cause?: unknown;
};

const storybookLink = /^\n[^\n]*Click to debug the error directly in Storybook: [^\n]*\n\n/;
const errorsTheEngineThrows = new Set([
  "EvalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError",
]);

function isThrownError(value: unknown): value is ThrownError {
  return (
    typeof value === "object" && value !== null && typeof Reflect.get(value, "message") === "string"
  );
}

function reasonOf({ message }: ThrownError): string {
  return message.replace(storybookLink, "");
}

function causesOf(error: ThrownError, seen: readonly ThrownError[] = []): ThrownError[] {
  const chain = [...seen, error];
  return isThrownError(error.cause) && !chain.includes(error.cause)
    ? causesOf(error.cause, chain)
    : chain;
}

export function threwOf(errors: readonly ThrownError[]): string | undefined {
  const [first] = errors;
  if (first === undefined) return undefined;
  const cause = causesOf(first).at(-1) ?? first;
  if (cause.name === undefined || !errorsTheEngineThrows.has(cause.name)) return undefined;
  const [line = ""] = reasonOf(cause).split("\n");
  return `${cause.name}: ${line}`;
}

function described(error: ThrownError): string {
  const { name = "Error", stack, diff } = error;
  const message = reasonOf(error);
  const compared = typeof diff === "string" ? `\n${stripVTControlCharacters(diff)}` : "";
  if (!stack) return `${message}${compared}`;
  return compared === "" && stack.includes(`${name}: ${message}`)
    ? stack
    : `${name}: ${message}${compared}\n${stack}`;
}

export function messagesOf(errors: readonly unknown[]): string[] {
  return errors.map((error) =>
    isThrownError(error) ? causesOf(error).map(described).join("\nCaused by: ") : inspect(error),
  );
}

function nameOf(testCase: TestCase): string {
  const names = [testCase.name];
  let parent = testCase.parent;
  while (parent.type === "suite") {
    names.unshift(parent.name);
    parent = parent.parent;
  }
  return names.join(" ");
}

function observedOf(testCase: TestCase, file: string): ObservedTest {
  const result = testCase.result();
  const errors = result.errors ?? [];
  const threw = result.state === "failed" ? threwOf(errors) : undefined;
  return {
    file,
    name: nameOf(testCase),
    state: result.state === "passed" || result.state === "failed" ? result.state : "skipped",
    messages: messagesOf(errors),
    ms: testCase.diagnostic()?.duration ?? 0,
    ...(threw === undefined ? {} : { threw }),
  };
}

function fileOf(root: string, { moduleId }: TestModule): string {
  return relative(root, moduleId).replaceAll("\\", "/");
}

function errorsOutsideTests(testModule: TestModule): ThrownError[] {
  return [testModule, ...testModule.children.allSuites()].flatMap((each) => each.errors());
}

function observedIn(
  root: string,
  testModule: TestModule,
  unhandledErrors: readonly unknown[],
): ObservedTest[] {
  const file = fileOf(root, testModule);
  const tests = [...testModule.children.allTests()];
  const state = testModule.state();
  if (tests.length === 0 && state !== "passed" && state !== "skipped") {
    const own = testModule.errors();
    return [
      {
        file,
        name: "the file's collection",
        state: "failed",
        messages: messagesOf(own.length > 0 ? own : unhandledErrors.filter(isThrownError)),
        ms: 0,
        collectionError: true,
      },
    ];
  }
  const besideAnError = unhandledErrors.length > 0 || errorsOutsideTests(testModule).length > 0;
  return tests.map((testCase) => ({
    ...observedOf(testCase, file),
    ...(besideAnError ? { besideAnError } : {}),
  }));
}

function isObservedTest(value: unknown): value is ObservedTest {
  if (typeof value !== "object" || value === null) return false;
  const state: unknown = Reflect.get(value, "state");
  const messages: unknown = Reflect.get(value, "messages");
  const threw: unknown = Reflect.get(value, "threw");
  const collectionError: unknown = Reflect.get(value, "collectionError");
  const besideAnError: unknown = Reflect.get(value, "besideAnError");
  return (
    typeof Reflect.get(value, "file") === "string" &&
    typeof Reflect.get(value, "name") === "string" &&
    (state === "passed" || state === "failed" || state === "skipped") &&
    Array.isArray(messages) &&
    messages.every((message) => typeof message === "string") &&
    typeof Reflect.get(value, "ms") === "number" &&
    (threw === undefined || typeof threw === "string") &&
    (collectionError === undefined || collectionError === true) &&
    (besideAnError === undefined || besideAnError === true)
  );
}

function linesOf(tests: readonly ObservedTest[]): string {
  return tests.map((each) => `${JSON.stringify(each)}\n`).join("");
}

export function parseObservedTests(report: string): ObservedTest[] {
  return report.split("\n").flatMap((line) => {
    try {
      const parsed: unknown = JSON.parse(line);
      return isObservedTest(parsed) ? [parsed] : [];
    } catch {
      return [];
    }
  });
}

function reportFile(): string {
  const file = process.env[observedTestsVariable];
  if (file === undefined) throw new Error(`Set ${observedTestsVariable} to the report's path.`);
  return file;
}

export default class ObservedTestsReporter implements Reporter {
  private root = "";

  onInit(vitest: Vitest): void {
    this.root = vitest.config.root;
  }

  onTestCaseResult(testCase: TestCase): void {
    const file = fileOf(this.root, testCase.module);
    appendFileSync(reportFile(), linesOf([observedOf(testCase, file)]));
  }

  onTestRunEnd(testModules: readonly TestModule[], unhandledErrors: readonly unknown[]): void {
    writeFileSync(
      reportFile(),
      linesOf(
        testModules.flatMap((testModule) => observedIn(this.root, testModule, unhandledErrors)),
      ),
    );
    const outsideTests = [...unhandledErrors, ...testModules.flatMap(errorsOutsideTests)];
    for (const message of messagesOf(outsideTests)) {
      process.stderr.write(`An error outside every test: ${message}\n`);
    }
  }
}
