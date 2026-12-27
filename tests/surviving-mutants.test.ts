import { readdirSync } from "node:fs";
import { basename } from "node:path";
import { expect, test } from "vite-plus/test";
import { addedTo, type MutationReport, survivorsIn } from "#/scripts/surviving-mutants.ts";
import { workflowAt } from "#/tests/support/workflows.ts";

const at = (line: number, column: number) => ({ line, column });

const report: MutationReport = {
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

test("a change that is no longer caught is new, though one like it on an equal line is now caught", () => {
  const twice = (first: string, second: string): MutationReport => ({
    files: {
      "src/a.ts": {
        source: "return true;\nreturn true;\n",
        mutants: [second, first].map((status, at0) => ({
          status,
          replacement: "false",
          location: { start: at(2 - at0, 8), end: at(2 - at0, 12) },
        })),
      },
    },
  });
  const known = survivorsIn(twice("Survived", "Killed"));

  expect(addedTo(known, survivorsIn(twice("Survived", "Killed")))).toEqual([]);
  expect(addedTo(known, survivorsIn(twice("Killed", "Survived")))).toEqual([
    "src/a.ts: return true; | true => false (2)",
  ]);
});

test("the daily job breaks each package that has a list of survivors, and no other", () => {
  const { jobs } = workflowAt(".github/workflows/mutation.yml");
  const lists = readdirSync("scripts/surviving-mutants").map((file) => basename(file, ".txt"));
  expect(jobs?.mutants?.strategy).toMatchObject({ matrix: { package: lists.toSorted() } });
});
