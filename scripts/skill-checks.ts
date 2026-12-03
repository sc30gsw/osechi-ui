import { relative } from "node:path";
import { isModelFile } from "#/scripts/formal-verification.ts";

export type ReplaceEdit = {
  readonly file: string;
  readonly replace: string;
  readonly with: string;
};

export type CopyEdit = {
  readonly file: string;
  readonly copy: string;
};

export type Edit = ReplaceEdit | CopyEdit;

export type VitestRun = {
  readonly tool: "vitest";
  readonly files: readonly string[];
  readonly projects?: readonly string[];
  readonly seed?: number;
  readonly timeoutMs?: number;
};

export type CheckRun = {
  readonly tool: "check";
  readonly timeoutMs?: number;
};

export type TlaTsRun = {
  readonly tool: "tla-ts";
  readonly model: string;
  readonly timeoutMs?: number;
};

export type E2eRun = {
  readonly tool: "e2e";
  readonly files: readonly string[];
  readonly target?: string;
  readonly grep?: string;
  readonly timeoutMs?: number;
};

export type Run = VitestRun | CheckRun | TlaTsRun | E2eRun;

export type Failure = {
  readonly file: string;
  readonly test?: string;
  readonly saying?: string;
};

export type PassTarget = {
  readonly file: string;
  readonly test: string;
};

export type FailExpect = {
  readonly fail: readonly Failure[];
  readonly othersPass?: true;
};

export type PassExpect = {
  readonly pass: readonly PassTarget[];
  readonly printing?: string;
  readonly slowerThanMs?: number;
};

export type Expect = FailExpect | PassExpect;

export type Step = {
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
  isTracked(path: string): boolean;
  isVitestTestFile(path: string): boolean;
};

export type ObservedTest = {
  readonly file: string;
  readonly name: string;
  readonly state: "passed" | "failed" | "skipped";
  readonly messages: readonly string[];
  readonly ms: number;
};

export type Observed = {
  readonly exit: number | null;
  readonly timedOut?: boolean;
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
    if (!tree.isTracked(edit.copy)) {
      problems.push(`${prefix}: copy source \`${edit.copy}\` is not a tracked file.`);
    }
    if (tree.read(edit.file) !== undefined) {
      problems.push(`${prefix}: copy target \`${edit.file}\` already exists.`);
    }
    return problems;
  }
  const content = tree.read(edit.file);
  if (content === undefined) {
    return [`${prefix}: edit target \`${edit.file}\` does not exist.`];
  }
  if (edit.replace.length === 0) {
    return [`${prefix}: replace anchor in \`${edit.file}\` is empty.`];
  }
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

function validateRun(prefix: string, run: Run, tree: CheckTree): string[] {
  if (run.tool === "check") return [];
  if (run.tool === "tla-ts") {
    const problems: string[] = [];
    if (!tree.isTracked(run.model)) {
      problems.push(`${prefix}: tla-ts model \`${run.model}\` is not tracked.`);
    }
    if (!isModelFile(run.model)) {
      problems.push(`${prefix}: \`${run.model}\` is not a model file.`);
    }
    return problems;
  }
  if (run.tool === "e2e") {
    if (run.files.length === 0) return [`${prefix}: e2e run names no files.`];
    return run.files.flatMap((file) => {
      const problems: string[] = [];
      if (!tree.isTracked(file)) problems.push(`${prefix}: e2e file \`${file}\` is not tracked.`);
      if (!file.endsWith(".e2e.ts"))
        problems.push(`${prefix}: \`${file}\` is not an *.e2e.ts file.`);
      return problems;
    });
  }
  if (run.files.length === 0) return [`${prefix}: vitest run names no files.`];
  return run.files.flatMap((file) => {
    const problems: string[] = [];
    if (!tree.isTracked(file)) problems.push(`${prefix}: vitest file \`${file}\` is not tracked.`);
    if (!tree.isVitestTestFile(file)) {
      problems.push(`${prefix}: \`${file}\` is not a Vitest test file.`);
    }
    return problems;
  });
}

function validateStep(prefix: string, step: Step, tree: CheckTree): string[] {
  const problems = validateRun(prefix, step.run, tree);
  const runFiles =
    step.run.tool === "vitest" || step.run.tool === "e2e" ? new Set(step.run.files) : undefined;
  if ("fail" in step.expect) {
    if (step.expect.fail.length === 0) {
      problems.push(`${prefix}: fail expectation lists no failures.`);
    }
    for (const failure of step.expect.fail) {
      if (runFiles !== undefined && !runFiles.has(failure.file)) {
        problems.push(
          `${prefix}: expected failure file \`${failure.file}\` is not in the step's run files.`,
        );
      }
    }
  } else {
    if (step.expect.pass.length === 0) {
      problems.push(`${prefix}: pass expectation lists no tests.`);
    }
    for (const target of step.expect.pass) {
      if (runFiles !== undefined && !runFiles.has(target.file)) {
        problems.push(
          `${prefix}: expected passing file \`${target.file}\` is not in the step's run files.`,
        );
      }
    }
  }
  return problems;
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

function matchesFailure(test: ObservedTest, failure: Failure): boolean {
  if (test.state !== "failed") return false;
  if (test.file !== failure.file) return false;
  if (failure.test !== undefined && !test.name.includes(failure.test)) return false;
  if (
    failure.saying !== undefined &&
    !test.messages.some((message) => message.includes(failure.saying ?? ""))
  ) {
    return false;
  }
  return true;
}

function judgeFailureExpect(expectation: FailExpect, observed: Observed): string[] {
  const problems: string[] = [];
  if (observed.exit === 0) {
    problems.push("Expected the run to fail (non-zero exit), but it exited 0.");
  }
  if (observed.diagnosticRun) {
    for (const failure of expectation.fail) {
      if (!observed.output.includes(failure.file)) {
        problems.push(`Expected diagnostic output to name \`${failure.file}\`.`);
      }
      if (failure.saying !== undefined && !observed.output.includes(failure.saying)) {
        problems.push(`Expected diagnostic output to contain \`${failure.saying}\`.`);
      }
    }
    return problems;
  }
  for (const failure of expectation.fail) {
    if (!observed.tests.some((test) => matchesFailure(test, failure))) {
      const detail = [
        failure.file,
        failure.test === undefined ? undefined : `test "${failure.test}"`,
        failure.saying === undefined ? undefined : `saying "${failure.saying}"`,
      ]
        .filter((part) => part !== undefined)
        .join(" ");
      problems.push(`No failed test matched expected failure: ${detail}.`);
    }
  }
  if (expectation.othersPass) {
    const unexpected = observed.tests.filter(
      (test) =>
        test.state === "failed" &&
        !expectation.fail.some((failure) => matchesFailure(test, failure)),
    );
    for (const extra of unexpected) {
      problems.push(`Unexpected failure in ${extra.file} > ${extra.name}.`);
    }
  }
  return problems;
}

function judgePassExpect(expectation: PassExpect, observed: Observed): string[] {
  const problems: string[] = [];
  if (observed.exit !== 0) {
    problems.push(`Expected the run to pass (exit 0), but it exited ${observed.exit}.`);
  }
  for (const target of expectation.pass) {
    const matched = observed.tests.find(
      (test) =>
        test.state === "passed" && test.file === target.file && test.name.includes(target.test),
    );
    if (matched === undefined) {
      problems.push(`Expected passing test \`${target.file}\` > "${target.test}" was not found.`);
    } else if (expectation.slowerThanMs !== undefined && matched.ms < expectation.slowerThanMs) {
      problems.push(
        `Expected \`${target.file}\` > "${target.test}" to take at least ${expectation.slowerThanMs}ms, but it took ${matched.ms}ms.`,
      );
    }
  }
  if (expectation.printing !== undefined && !observed.output.includes(expectation.printing)) {
    problems.push(`The run printed no \`${expectation.printing}\`.`);
  }
  return problems;
}

export function verdictOf(expectation: Expect, observed: Observed): string[] {
  if (observed.timedOut || observed.exit === null) {
    return ["The run timed out or was killed by a signal, which never counts as a holding result."];
  }
  return "fail" in expectation
    ? judgeFailureExpect(expectation, observed)
    : judgePassExpect(expectation, observed);
}

function normaliseState(status: unknown): ObservedTest["state"] {
  if (status === "passed" || status === "failed") return status;
  return "skipped";
}

function assertionToObserved(file: string, entry: unknown): ObservedTest | undefined {
  if (typeof entry !== "object" || entry === null) return undefined;
  const fullName: unknown = Reflect.get(entry, "fullName");
  const title: unknown = Reflect.get(entry, "title");
  const fallbackTitle = typeof title === "string" ? title : "";
  const name = typeof fullName === "string" && fullName.length > 0 ? fullName : fallbackTitle;
  const state = normaliseState(Reflect.get(entry, "status"));
  const rawMessages: unknown = Reflect.get(entry, "failureMessages");
  const messages = Array.isArray(rawMessages)
    ? rawMessages.filter((item): item is string => typeof item === "string")
    : [];
  const duration: unknown = Reflect.get(entry, "duration");
  const ms = typeof duration === "number" && Number.isFinite(duration) ? duration : 0;
  return { file, name, state, messages, ms };
}

export function parseVitestJsonReport(jsonText: string, rootDirectory: string): ObservedTest[] {
  const parsed: unknown = JSON.parse(jsonText);
  if (typeof parsed !== "object" || parsed === null) return [];
  const suites: unknown = Reflect.get(parsed, "testResults");
  if (!Array.isArray(suites)) return [];
  const results: ObservedTest[] = [];
  for (const suite of suites) {
    if (typeof suite !== "object" || suite === null) continue;
    const rawName: unknown = Reflect.get(suite, "name");
    if (typeof rawName !== "string") continue;
    const file = relative(rootDirectory, rawName).replaceAll("\\", "/");
    const assertions: unknown = Reflect.get(suite, "assertionResults");
    if (!Array.isArray(assertions)) continue;
    for (const assertion of assertions) {
      const observed = assertionToObserved(file, assertion);
      if (observed !== undefined) results.push(observed);
    }
  }
  return results;
}
