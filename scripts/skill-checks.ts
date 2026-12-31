import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { isModelFile } from "#/scripts/formal-verification.ts";
import type { StoriesJudged } from "#/scripts/repository.ts";

type ReplaceEdit = {
  readonly file: string;
  readonly replace: string;
  readonly with: string;
};

type CopyEdit = {
  readonly file: string;
  readonly copy: string;
};

export type Edit = ReplaceEdit | CopyEdit;

type VitestRun = StoriesJudged & {
  readonly tool: "vitest";
  readonly files: readonly string[];
  readonly projects?: readonly string[];
  readonly testNamePattern?: string;
  readonly passWithNoTests?: true;
  readonly stopsAtTheFirstFailure?: true;
  readonly seed?: number;
  readonly timeoutMs?: number;
};

type CheckRun = {
  readonly tool: "check";
  readonly timeoutMs?: number;
};

type TlcRun = {
  readonly tool: "tlc";
  readonly model: string;
  readonly timeoutMs?: number;
};

type E2eRun = {
  readonly tool: "e2e";
  readonly files: readonly string[];
  readonly config?: string;
  readonly target?: string;
  readonly grep?: string;
  readonly seed?: number;
  readonly timeoutMs?: number;
};

export type Run = VitestRun | CheckRun | TlcRun | E2eRun;

type Failure = {
  readonly file: string;
  readonly test?: string;
  readonly saying?: string;
};

type PassTarget = {
  readonly file: string;
  readonly test: string;
};

type FailExpect = {
  readonly fail: readonly Failure[];
  readonly othersPass?: true;
};

type PassExpect = {
  readonly pass: readonly PassTarget[];
  readonly printing?: string;
  readonly slowerThanMs?: number;
};

export type Expect = FailExpect | PassExpect;

type Step = {
  readonly run: Run;
  readonly expect: Expect;
};

export type Break = {
  readonly name: string;
  readonly why: string;
  readonly edits: readonly Edit[];
  readonly steps: readonly Step[];
};

export type SkillChecks = {
  readonly run: readonly Run[];
  readonly breaks: readonly Break[];
};

export type CheckTree = {
  read(path: string): string | undefined;
  exists(path: string): boolean;
  isTracked(path: string): boolean;
  isVitestTestFile(path: string): boolean;
};

export type ObservedTest = {
  readonly file: string;
  readonly name: string;
  readonly state: "passed" | "failed" | "skipped";
  readonly messages: readonly string[];
  readonly ms: number;
  readonly collectionError?: true;
  readonly besideAnError?: true;
  readonly threw?: string;
};

export type RunEnd =
  | { readonly kind: "exited"; readonly code: number }
  | { readonly kind: "timedOut" }
  | { readonly kind: "killed" }
  | { readonly kind: "infrastructureFailed" };

export type Observed = {
  readonly end: RunEnd;
  readonly diagnosticRun?: boolean;
  readonly output: string;
  readonly tests: readonly ObservedTest[];
};

export function skillChecks(checks: SkillChecks): SkillChecks {
  return checks;
}

function countOccurrences(text: string, needle: string): number {
  if (needle.length === 0) return 0;
  let count = 0;
  let index = 0;
  while ((index = text.indexOf(needle, index)) !== -1) {
    count += 1;
    index += needle.length;
  }
  return count;
}

function validateEdit(prefix: string, edit: Edit, tree: CheckTree): string[] {
  if ("copy" in edit) {
    const problems: string[] = [];
    if (edit.file.trim().length === 0) problems.push(`${prefix}: copy target path is empty.`);
    if (edit.copy.trim().length === 0 || !tree.isTracked(edit.copy)) {
      problems.push(`${prefix}: copy source \`${edit.copy}\` is not a tracked file.`);
    }
    if (edit.file.trim().length > 0 && tree.exists(edit.file)) {
      problems.push(`${prefix}: copy target \`${edit.file}\` already exists.`);
    }
    return problems;
  }
  const content = tree.read(edit.file);
  if (content === undefined) return [`${prefix}: edit target \`${edit.file}\` does not exist.`];
  if (edit.replace.length === 0) return [`${prefix}: replace anchor in \`${edit.file}\` is empty.`];
  if (edit.replace === edit.with) {
    return [`${prefix}: replace and with in \`${edit.file}\` are identical.`];
  }
  const hits = countOccurrences(content, edit.replace);
  if (hits !== 1) {
    return [
      `${prefix}: replace anchor in \`${edit.file}\` occurred ${hits} times (expected exactly 1).`,
    ];
  }
  return [];
}

function tlcRunProblems(prefix: string, run: TlcRun, tree: CheckTree): string[] {
  const problems: string[] = [];
  if (!tree.isTracked(run.model)) {
    problems.push(`${prefix}: TLC model \`${run.model}\` is not tracked.`);
  }
  if (!isModelFile(run.model) || run.model.endsWith(".cfg")) {
    problems.push(`${prefix}: \`${run.model}\` is not a .tla or .tla.ts model.`);
  }
  return problems;
}

function validateRun(prefix: string, run: Run, tree: CheckTree): string[] {
  if (run.tool === "check") return [];
  if (run.tool === "tlc") return tlcRunProblems(prefix, run, tree);
  if (run.tool === "e2e") {
    if (run.files.length === 0) return [`${prefix}: e2e run names no files.`];
    const configProblems =
      run.config !== undefined && !tree.isTracked(run.config)
        ? [`${prefix}: e2e config \`${run.config}\` is not a tracked file.`]
        : [];
    return [
      ...configProblems,
      ...run.files.flatMap((file) => {
        const problems: string[] = [];
        if (!tree.isTracked(file)) problems.push(`${prefix}: e2e file \`${file}\` is not tracked.`);
        if (!file.endsWith(".e2e.ts")) {
          problems.push(`${prefix}: \`${file}\` is not an *.e2e.ts file.`);
        }
        return problems;
      }),
    ];
  }
  if (run.files.length === 0) return [`${prefix}: vitest run names no files.`];
  const patternProblems =
    run.testNamePattern !== undefined && run.testNamePattern.trim().length === 0
      ? [`${prefix}: vitest test name pattern is empty.`]
      : [];
  return [
    ...patternProblems,
    ...run.files.flatMap((file) => {
      const problems: string[] = [];
      if (!tree.isTracked(file))
        problems.push(`${prefix}: vitest file \`${file}\` is not tracked.`);
      if (!tree.isVitestTestFile(file)) {
        problems.push(`${prefix}: \`${file}\` is not a Vitest test file.`);
      }
      return problems;
    }),
  ];
}

function validateFailureEntry(
  prefix: string,
  entry: Failure,
  runFiles: ReadonlySet<string> | undefined,
  judgedPerTest: boolean,
): string[] {
  const problems: string[] = [];
  if (entry.file.trim().length === 0) problems.push(`${prefix}: failure file is empty.`);
  if (entry.test !== undefined && entry.test.trim().length === 0) {
    problems.push(`${prefix}: failure test filter is empty.`);
  }
  if (entry.saying !== undefined && entry.saying.trim().length === 0) {
    problems.push(`${prefix}: failure saying filter is empty.`);
  }
  if (!judgedPerTest && entry.test !== undefined) {
    problems.push(`${prefix}: failure test filter is only supported for Vitest and e2e runs.`);
  }
  if (judgedPerTest && entry.test === undefined) {
    problems.push(
      `${prefix}: failure in \`${entry.file}\` names no law: give \`test\`, the test whose failure rejects the break.`,
    );
  }
  if (!judgedPerTest && entry.saying === undefined) {
    problems.push(
      `${prefix}: failure in \`${entry.file}\` names no law: give \`saying\`, the text the run prints when it rejects the break.`,
    );
  }
  if (runFiles !== undefined && !runFiles.has(entry.file)) {
    problems.push(
      `${prefix}: expected failure file \`${entry.file}\` is not in the step's run files.`,
    );
  }
  return problems;
}

function validateFailureEntries(
  prefix: string,
  expectation: FailExpect,
  runFiles: ReadonlySet<string> | undefined,
  tool: Run["tool"],
): string[] {
  if (expectation.fail.length === 0) return [`${prefix}: failure expectation lists no entries.`];
  const problems: string[] =
    tool !== "vitest" && expectation.othersPass
      ? [`${prefix}: othersPass is only supported for Vitest runs.`]
      : [];
  const lawFiles = new Set(expectation.fail.map(({ file }) => file));
  if (expectation.othersPass && runFiles !== undefined && runFiles.isSubsetOf(lawFiles)) {
    problems.push(
      `${prefix}: othersPass judges the run's files that no failure names, and each file has one. Drop it, so the run takes only its laws.`,
    );
  }
  for (const entry of expectation.fail) {
    problems.push(
      ...validateFailureEntry(prefix, entry, runFiles, tool === "vitest" || tool === "e2e"),
    );
  }
  return problems;
}

function validatePassEntries(
  prefix: string,
  expectation: PassExpect,
  runFiles: ReadonlySet<string> | undefined,
  tool: Run["tool"],
): string[] {
  if (tool !== "vitest")
    return [`${prefix}: pass expectations are only supported for Vitest runs.`];
  if (expectation.pass.length === 0) return [`${prefix}: passing expectation lists no entries.`];
  const problems: string[] =
    expectation.printing !== undefined && expectation.printing.trim().length === 0
      ? [`${prefix}: printing expectation is empty.`]
      : [];
  for (const target of expectation.pass) {
    if (target.file.trim().length === 0) problems.push(`${prefix}: passing file is empty.`);
    if (target.test.trim().length === 0) problems.push(`${prefix}: passing test name is empty.`);
    if (runFiles !== undefined && !runFiles.has(target.file)) {
      problems.push(
        `${prefix}: expected passing file \`${target.file}\` is not in the step's run files.`,
      );
    }
  }
  return problems;
}

function validateStep(prefix: string, step: Step, tree: CheckTree): string[] {
  const problems = validateRun(prefix, step.run, tree);
  const runFiles =
    step.run.tool === "vitest" || step.run.tool === "e2e" ? new Set(step.run.files) : undefined;
  const expectProblems =
    "fail" in step.expect
      ? validateFailureEntries(prefix, step.expect, runFiles, step.run.tool)
      : validatePassEntries(prefix, step.expect, runFiles, step.run.tool);
  return [...problems, ...expectProblems];
}

function validateBreak(
  skill: string,
  entry: Break,
  seenNames: Set<string>,
  tree: CheckTree,
): string[] {
  const prefix = `${skill} break "${entry.name}"`;
  const problems: string[] = [];
  if (entry.name.trim().length === 0) problems.push(`${skill}: break has an empty name.`);
  if (seenNames.has(entry.name)) problems.push(`${prefix}: duplicate break name.`);
  seenNames.add(entry.name);
  if (entry.why.trim().length === 0) problems.push(`${prefix}: empty why.`);
  if (entry.edits.length === 0) problems.push(`${prefix}: lists no edits.`);
  if (entry.steps.length === 0) problems.push(`${prefix}: lists no steps.`);
  for (const edit of entry.edits) {
    problems.push(...validateEdit(prefix, edit, tree));
  }
  for (const [index, step] of entry.steps.entries()) {
    problems.push(...validateStep(`${prefix} step ${index + 1}`, step, tree));
  }
  return problems;
}

export async function importChecks(root: string, skill: string): Promise<SkillChecks> {
  const modulePath = join(root, ".agents/skills", skill, "checks.ts");
  const loaded: unknown = await import(pathToFileURL(modulePath).href);
  const checks: unknown =
    typeof loaded === "object" && loaded !== null ? Reflect.get(loaded, "default") : undefined;
  if (checks === undefined) {
    throw new Error(`${skill}: ${modulePath} has no default export.`);
  }
  return checks as SkillChecks;
}

export function validateChecks(
  skill: string,
  checks: SkillChecks,
  tree: CheckTree,
): { readonly checks: SkillChecks; readonly problems: readonly string[] } {
  const problems: string[] = [];
  if (checks.run.length === 0) {
    problems.push(`${skill}: run list is empty.`);
  }
  for (const [index, run] of checks.run.entries()) {
    problems.push(...validateRun(`${skill} run ${index + 1}`, run, tree));
  }
  const seenNames = new Set<string>();
  for (const entry of checks.breaks) {
    problems.push(...validateBreak(skill, entry, seenNames, tree));
  }
  return { checks, problems };
}

export function runOfItsLaws({ run, expect }: Step): Run {
  if ((run.tool !== "vitest" && run.tool !== "e2e") || !("fail" in expect)) return run;
  const narrowedAlready = run.tool === "e2e" ? run.grep : run.testNamePattern;
  const lawFiles = new Set(expect.fail.map(({ file }) => file));
  const runsAnotherFile = run.files.some((file) => !lawFiles.has(file));
  const laws = expect.fail.flatMap(({ test }) => (test === undefined ? [] : [RegExp.escape(test)]));
  if (narrowedAlready !== undefined || runsAnotherFile || laws.length < expect.fail.length) {
    return run;
  }
  const pattern = laws.join("|");
  if (run.tool === "e2e") return { ...run, grep: pattern };
  return { ...run, testNamePattern: pattern.replaceAll("\\x20", "(?: > | )") };
}

function failsAs(test: ObservedTest, failure: Failure): boolean {
  if (test.collectionError) return false;
  if (test.state !== "failed") return false;
  if (test.file !== failure.file) return false;
  return failure.test === undefined || test.name.includes(failure.test);
}

const ranOutOfTime = new RegExp(
  [
    String.raw`(?:\w*Error: )?(?:Test|Hook) timed out in \d`,
    String.raw`(?:\w*Error: )?Property interrupted after \d+ tests`,
    "TEST_TIMEOUT: ",
    "ACTION_FAILED: operation timed out",
    "ACTION_FAILED: .* timed out (?:before the page answered|after its input was dispatched)",
  ]
    .map((opening) => `^${opening}`)
    .join("|"),
);

const whyUncounted = {
  threw:
    "Production threw where no assertion judged it, so these failures do not count. Catch the error in the test and assert on it:",
  ranOutOfTime:
    "These tests only ran out of time, which a busy machine does too, so they do not count. Where the break itself makes the test wait for ever, name the timeout in `saying`:",
};

type Uncounted = keyof typeof whyUncounted;

function uncountedBecause(
  { threw, messages }: ObservedTest,
  { saying }: Failure,
): Uncounted | undefined {
  if (threw !== undefined) return "threw";
  const onlyRanOutOfTime =
    messages.length > 0 && messages.every((message) => ranOutOfTime.test(message));
  return saying === undefined && onlyRanOutOfTime ? "ranOutOfTime" : undefined;
}

function matchesFailure(test: ObservedTest, failure: Failure): boolean {
  if (!failsAs(test, failure)) return false;
  if (uncountedBecause(test, failure) !== undefined) return false;
  if (
    failure.saying !== undefined &&
    !test.messages.some((message) => message.includes(failure.saying ?? ""))
  ) {
    return false;
  }
  return true;
}

function judgeDiagnosticFailures(failures: readonly Failure[], output: string): string[] {
  const problems: string[] = [];
  for (const failure of failures) {
    if (!output.includes(failure.file)) {
      problems.push(`Expected diagnostic output to name \`${failure.file}\`.`);
    }
    if (failure.saying !== undefined && !output.includes(failure.saying)) {
      problems.push(`Expected diagnostic output to contain \`${failure.saying}\`.`);
    }
  }
  return problems;
}

function formatFailureDetail(failure: Failure): string {
  return [
    failure.file,
    failure.test === undefined ? undefined : `test "${failure.test}"`,
    failure.saying === undefined ? undefined : `saying "${failure.saying}"`,
  ]
    .filter((part) => part !== undefined)
    .join(" ");
}

function unexpectedFailureProblems(
  failures: readonly Failure[],
  tests: readonly ObservedTest[],
): string[] {
  return tests
    .filter(
      (test) => test.state === "failed" && !failures.some((failure) => failure.file === test.file),
    )
    .map((extra) => `Unexpected failure in ${testNameOf(extra)}.`);
}

function withUncounted(text: string, failure: Failure, tests: readonly ObservedTest[]): string {
  const failed = tests.filter((test) => failsAs(test, failure));
  return Object.entries(whyUncounted).reduce(
    (told, [reason, why]) =>
      withSection(
        told,
        why,
        failed
          .filter((test) => uncountedBecause(test, failure) === reason)
          .map((test) =>
            test.threw === undefined ? testNameOf(test) : `${testNameOf(test)}: ${test.threw}`,
          ),
      ),
    text,
  );
}

function judgeFailureExpect(expectation: FailExpect, observed: Observed, exit: number): string[] {
  const problems: string[] =
    exit === 0 ? ["Expected the run to fail (non-zero exit), but it exited 0."] : [];
  if (observed.diagnosticRun) {
    return [...problems, ...judgeDiagnosticFailures(expectation.fail, observed.output)];
  }
  for (const failure of expectation.fail) {
    if (!observed.tests.some((test) => matchesFailure(test, failure))) {
      problems.push(
        withUncounted(
          `No failed test matched expected failure: ${formatFailureDetail(failure)}.`,
          failure,
          observed.tests,
        ),
      );
    }
  }
  if (expectation.othersPass) {
    problems.push(...unexpectedFailureProblems(expectation.fail, observed.tests));
  }
  return problems;
}

function judgePassExpect(expectation: PassExpect, observed: Observed, exit: number): string[] {
  const problems: string[] = [];
  if (exit !== 0) {
    problems.push(`Expected the run to pass (exit 0), but it exited ${exit}.`);
  }
  for (const target of expectation.pass) {
    const matched = observed.tests.filter(
      (test) =>
        test.state === "passed" && test.file === target.file && test.name.includes(target.test),
    );
    if (matched.length === 0) {
      problems.push(`Expected passing test \`${target.file}\` > "${target.test}" was not found.`);
    } else if (
      expectation.slowerThanMs !== undefined &&
      !matched.some((test) => test.ms >= (expectation.slowerThanMs ?? 0))
    ) {
      const slowest = Math.max(...matched.map((test) => test.ms));
      problems.push(
        `Expected \`${target.file}\` > "${target.test}" to take at least ${expectation.slowerThanMs}ms, but it took ${slowest}ms.`,
      );
    }
  }
  if (expectation.printing !== undefined && !observed.output.includes(expectation.printing)) {
    problems.push(`The run printed no \`${expectation.printing}\`.`);
  }
  return problems;
}

const runFailures = {
  timedOut: "timed out",
  killed: "was killed by a signal",
  infrastructureFailed: "could not start or failed in its infrastructure",
} satisfies Record<Exclude<RunEnd["kind"], "exited">, string>;

export function describeEnd(end: RunEnd): string {
  return end.kind === "exited" ? `exited ${end.code}` : runFailures[end.kind];
}

export function testNameOf({ file, name }: Pick<ObservedTest, "file" | "name">): string {
  return `${file} > ${name}`;
}

export function withSection(text: string, heading: string, lines: readonly string[]): string {
  return lines.length === 0
    ? text
    : [text, heading, ...lines.map((line) => `  ${line}`)].join("\n");
}

const outputLinesShown = 20;

export function withOutputTail(line: string, { output }: Observed): string {
  const tail = output
    .split("\n")
    .filter((outputLine) => outputLine.trim().length > 0)
    .slice(-outputLinesShown);
  return withSection(line, "The end of its output:", tail);
}

function neverHolds(failure: string): string[] {
  return [`The run ${failure}, which never counts as a holding result.`];
}

export function verdictOf(expectation: Expect, observed: Observed): string[] {
  const { end } = observed;
  if (end.kind !== "exited")
    return neverHolds(runFailures[end.kind]).map((line) => withOutputTail(line, observed));
  const unloaded = observed.tests.filter((test) => test.collectionError);
  if (unloaded.length > 0) {
    const causes = unloaded.flatMap(({ file, messages }) =>
      messages.flatMap((message) =>
        `${file}: ${message}`
          .split("\n")
          .filter((line) => !/^\s+at /.test(line))
          .slice(0, outputLinesShown),
      ),
    );
    return neverHolds("failed in its collection").map((line) =>
      causes.length === 0
        ? withOutputTail(line, observed)
        : withSection(line, "What its files threw:", causes),
    );
  }
  return "fail" in expectation
    ? judgeFailureExpect(expectation, observed, end.code)
    : judgePassExpect(expectation, observed, end.code);
}
