import { readdirSync } from "node:fs";
import { basename } from "node:path";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import {
  addedTo,
  fileOf,
  isMeasuredBy,
  type MutationReport,
  survivorsIn,
} from "#/scripts/surviving-mutants.ts";
import { workflowAt } from "#/tests/support/workflows.ts";

type Measured = Pick<MutationReport, "files">;

const at = (line: number, column: number) => ({ line, column });

const report: Measured = {
  files: {
    "src/a.ts": {
      source: "const on = true;\nif (on) {\n  go();\n}\n",
      mutants: [
        {
          status: "Survived",
          replacement: "false",
          location: { start: at(1, 12), end: at(1, 16) },
        },
        { status: "NoCoverage", replacement: "{}", location: { start: at(2, 9), end: at(4, 2) } },
        { status: "Killed", replacement: "false", location: { start: at(2, 5), end: at(2, 7) } },
        { status: "Timeout", replacement: "true", location: { start: at(2, 5), end: at(2, 7) } },
      ],
    },
  },
};

test("a change no test caught is named by its file and what it changes, not by its line number", () => {
  expect(survivorsIn(report)).toEqual([
    "src/a.ts: const on = true; | true => false",
    "src/a.ts: if (on) { | { … => {}",
  ]);
});

const onEqualLines = (...statuses: string[]): Measured => ({
  files: {
    "src/a.ts": {
      source: "return true;\n".repeat(statuses.length),
      mutants: statuses.map((status, index) => ({
        status,
        replacement: "false",
        location: { start: at(index + 1, 8), end: at(index + 1, 12) },
      })),
    },
  },
});

test("a change that is no longer caught is new, though one like it on an equal line is now caught", () => {
  const known = survivorsIn(onEqualLines("Survived", "Killed"));

  expect(addedTo(known, known)).toEqual([]);
  expect(addedTo(known, survivorsIn(onEqualLines("Killed", "Survived")))).toEqual([
    "src/a.ts: return true; | true => false (2 of 2)",
  ]);
});

test("a caught change on a further equal line makes none of the known ones new, and one no test catches names them all", () => {
  for (const known of [["Survived"], ["Survived", "Killed", "Survived"]]) {
    expect(
      addedTo(survivorsIn(onEqualLines(...known)), survivorsIn(onEqualLines("Killed", ...known))),
    ).toEqual([]);
  }
  expect(
    addedTo(
      survivorsIn(onEqualLines("Survived")),
      survivorsIn(onEqualLines("Survived", "Survived")),
    ),
  ).toEqual([
    "src/a.ts: return true; | true => false (1 of 2)",
    "src/a.ts: return true; | true => false (2 of 2)",
  ]);
});

test("equal changes keep their order when the report gives them in another", () => {
  const [[file, { source, mutants }] = ["", { source: "", mutants: [] }]] = Object.entries(
    onEqualLines("Survived", "Killed").files,
  );

  expect(survivorsIn({ files: { [file]: { source, mutants: mutants.toReversed() } } })).toEqual([
    "src/a.ts: return true; | true => false (1 of 2)",
  ]);
});

type DailyMatrix = {
  readonly package: readonly string[];
  readonly part: readonly string[];
  readonly include: readonly { readonly package: string; readonly part: string }[];
};

test("the daily job breaks each package that has a list of survivors, in all its parts, and no other", () => {
  const { jobs } = workflowAt(".github/workflows/mutation.yml");
  const lists = readdirSync("scripts/surviving-mutants").map((file) => basename(file, ".txt"));
  const { matrix } = (jobs?.mutants?.strategy ?? {}) as { matrix: DailyMatrix };
  const measured = [
    ...matrix.package.flatMap((name) => matrix.part.map((part) => ({ package: name, part }))),
    ...matrix.include,
  ];
  const partsOf = Map.groupBy(measured, (job) => job.package);

  expect([...partsOf.keys()].toSorted()).toEqual(lists.toSorted());
  for (const [name, jobsOfIt] of partsOf) {
    const all = jobsOfIt.map((_, index) => `${index + 1}/${jobsOfIt.length}`);
    expect([name, jobsOfIt.map(({ part }) => part)]).toEqual([name, all]);
  }
});

test("a survivor names its file, also when the line of code has a colon", () => {
  const [survivor = ""] = survivorsIn({
    files: {
      "src/a.ts": {
        source: "const on = { a: true };\n",
        mutants: [
          {
            status: "Survived",
            replacement: "false",
            location: { start: at(1, 17), end: at(1, 21) },
          },
        ],
      },
    },
  });
  expect(fileOf(survivor)).toBe("src/a.ts");
});

test("a file that a run was asked for is measured, also when nothing in it can change", () => {
  const report = { config: { mutate: ["src/**/*.{ts,tsx}"] }, files: {} };
  expect(isMeasuredBy(report, "src/a.ts: const a = 1; | 1 => 2")).toBe(true);
  expect(isMeasuredBy(report, "other/a.ts: const a = 1; | 1 => 2")).toBe(false);
});

test("a file in the report is measured, also when the run was asked for some of its lines", () => {
  const report = {
    config: { mutate: ["src/a.ts:1-9"] },
    files: { "src/a.ts": { source: "", mutants: [] } },
  };
  expect(isMeasuredBy(report, "src/a.ts: const a = 1; | 1 => 2")).toBe(true);
});

test("a package without browser tests is measured against the tests in core that draw its components", async () => {
  vi.resetModules();
  vi.stubEnv("OSECHI_MUTATED_PACKAGE", "dates");
  onTestFinished(() => void vi.unstubAllEnvs());
  const { default: dates } = await import("#/stryker.config.ts");
  const isKept = (file: string) => dates.ignorePatterns.includes(`!packages/core/tests/${file}`);

  expect(dates.mutate).toEqual(["packages/dates/src/**/*.{ts,tsx}"]);
  for (const drawing of ["week-picker.browser.test.tsx", "component-spec.browser.test.ts"]) {
    expect(isKept(drawing), drawing).toBe(true);
  }
  expect(isKept("tooltip.browser.test.tsx")).toBe(false);
  const unreached = process.env.OSECHI_UNREACHED_COMPONENTS?.split(" ");
  expect(unreached).toContain("Tooltip");
  for (const component of ["WeekPicker", "HiddenDatesInput"]) {
    expect(unreached).not.toContain(component);
  }
});
