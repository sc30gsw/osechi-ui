import { spawnSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import e2eConfig from "#/e2e.config.ts";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { e2eSelectionOf } from "#/tests/support/e2e-listing.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { mutationCommandProblems, mutationEntriesOf } from "#/tests/support/skill-commands.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const e2eFiles = globSync(e2eConfig.tests, { cwd: repositoryRoot }).sort();
const served = "apps/playground/tests/text-input.e2e.ts";
const firstTestLine =
  readFileSync(join(repositoryRoot, served), "utf8")
    .split("\n")
    .findIndex((line) => line.trimStart().startsWith("test(")) + 1;
const notAnE2eFile = ["apps/playground/tests/nothing.e2e.ts", "packages/core/tests/box.test.tsx"];
const optionsNotTaken = [
  ["--repeat-each", "3"],
  ["--retries", "0"],
  ["--workers", "2"],
  ["-w", "2"],
  ["--trace", "on"],
  ["--video", "on"],
  ["--output", ".e2e/proof/generated"],
  ["--timings", "text-input"],
  ["-u"],
  ["--max-failures", "1"],
  ["--tag", "ported"],
  ["--last-failed"],
  ["--shard", "1/2"],
  ["--changed-since", "origin/main"],
  ["--pass-with-no-tests"],
];

type Listed = { file: string; title: string };

function listedByTheRunner(args: readonly string[]): Listed[] | undefined {
  const run = spawnSync(
    join(repositoryRoot, "node_modules/.bin/e2e"),
    ["list", ...args, "--reporter", "json"],
    { cwd: repositoryRoot, encoding: "utf8", env: { ...process.env, E2E_TELEMETRY_DISABLED: "1" } },
  );
  if (run.status !== 0) return undefined;
  const pairs: unknown = Reflect.get(JSON.parse(run.stdout), "pairs");
  return Array.isArray(pairs) ? pairs : undefined;
}

function e2eArgumentsOf(entry: string): string[] {
  const [command] = mutationEntriesOf(entry)[0]?.commands ?? [];
  if (command?.runner !== "e2e") throw new Error(`${entry} gives no e2e command.`);
  return command.args;
}

function selectionOf(written: string) {
  return e2eSelectionOf(e2eArgumentsOf(`- Mutation: run \`${written}\`.`), enginesToVerify());
}

function gateProblems(written: string): string[] {
  return mutationCommandProblems("fixture", `- Mutation: run \`${written}\`.`, [], () => "");
}

test.each([
  [`vp run e2e run ${served}:${firstTestLine}`],
  ["vp run e2e run text-input"],
  ['vp run e2e run "apps/**/text-*.e2e.ts"'],
  [`vp run e2e run ${served} --reporter dot`],
  [`vp run e2e run ${served} --reporter line`],
  [`vp run e2e run ${served} --reporter list,junit`],
  [`vp run e2e run --reporter=line ${served}`],
  [`vp run e2e run ${served} --target chromium`],
  [`vp run e2e run ${served} --grep "keyboard focus"`],
])("the mutation-command gate takes `%s`", (written) => {
  expect(gateProblems(written)).toEqual([]);
  expect(selectionOf(written)).toEqual({ files: [served] });
});

test.each([
  ["vp run e2e run apps/d/tests/d.e2e.ts", "whose apps/d/tests/d.e2e.ts names no e2e file"],
  [
    "vp run e2e run packages/b/tests/b.test.ts",
    "whose packages/b/tests/b.test.ts names no e2e file",
  ],
  [`vp run e2e run ${served} --last-failed`, "whose --last-failed is no option"],
  [`vp run e2e run ${served} --changed-since origin/main`, "whose --changed-since is no option"],
  [`vp run e2e run ${served} --shard 2/3`, "whose --shard is no option"],
  [`vp run e2e run ${served} --pass-with-no-tests`, "whose --pass-with-no-tests is no option"],
  [`vp run e2e run ${served} --grep "no such title"`, "which selects no test"],
  [`vp run e2e run ${served} --target nowhere`, "whose --target nowhere is no installed engine"],
  ["vp run e2e run --grep border", "which names no e2e file"],
  [`vp run e2e run ${served} --repeat-each 3`, "whose --repeat-each is no option"],
  [`vp run e2e run --trace ${served}`, "whose --trace is no option"],
  [`vp run e2e run --video ${served}`, "whose --video is no option"],
  [`vp run e2e run ${served} --output apps/playground`, "whose --output is no option"],
  [`vp run e2e run ${served} --timings text-input`, "whose --timings is no option"],
  [`vp run e2e run -w ${served}`, "whose -w is no option"],
])("the mutation-command gate refuses `%s`: %s", (written, why) => {
  const problems = gateProblems(written);

  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain(why);
});

function titleWordsOf(): string[] {
  const listed = listedByTheRunner([]);
  if (listed === undefined) throw new Error("e2e list failed.");
  return [...new Set(listed.map(({ title }) => title.split(" ").slice(0, 2).join(" ")))];
}

const spellings = [
  (path: string) => path,
  (path: string) => `./${path}`,
  (path: string) => `"${path}"`,
  (path: string) => basename(path, ".e2e.ts"),
  (path: string) => `"${path.replace(/([^/]{4})[^/]*\.e2e\.ts$/, "$1*.e2e.ts")}"`,
];

function commands(titles: readonly string[]) {
  return fc.record({
    files: fc.oneof(
      { weight: 7, arbitrary: fc.subarray(e2eFiles, { minLength: 1 }) },
      { weight: 1, arbitrary: fc.constant<string[]>([]) },
    ),
    strays: fc.oneof(
      { weight: 7, arbitrary: fc.constant<string[]>([]) },
      { weight: 1, arbitrary: fc.subarray(notAnE2eFile, { minLength: 1 }) },
    ),
    spelling: fc.nat({ max: spellings.length - 1 }),
    selection: fc
      .tuple(
        fc.option(
          fc.oneof(
            { weight: 3, arbitrary: fc.constantFrom(...titles) },
            { weight: 1, arbitrary: fc.constant("no such title") },
          ),
        ),
        fc.option(
          fc.oneof(
            { weight: 2, arbitrary: fc.constantFrom("chromium", "chromium,webkit") },
            { weight: 1, arbitrary: fc.constant("nowhere") },
          ),
        ),
      )
      .map(([grep, target]) => [
        ...(grep === null ? [] : [["--grep", grep]]),
        ...(target === null ? [] : [["--target", target]]),
      ]),
    reporter: fc.option(
      fc.constantFrom(["--reporter", "dot"], ["--reporter=line"], ["--reporter", "list,junit"]),
    ),
    notTaken: fc.oneof(
      { weight: 4, arbitrary: fc.constant<string[][]>([]) },
      { weight: 1, arbitrary: fc.subarray(optionsNotTaken, { minLength: 1, maxLength: 2 }) },
    ),
    order: fc.nat({ max: 1000 }),
  });
}

test("for generated e2e mutation commands, the check refuses any option but --target, --grep and --reporter, and otherwise selects the files e2e list gives for the files and the selection alone, or refuses for the reason the parts give, and every outcome occurs", async (context) => {
  const titles = titleWordsOf();
  const installed = enginesToVerify();
  const outcomes = { notTaken: 0, namesNoFile: 0, notInstalled: 0, selectsNothing: 0, selects: 0 };

  await assertProperty(
    context,
    fc.property(
      commands(titles),
      ({ files, strays, spelling, selection, reporter, notTaken, order }) => {
        const spell = spellings[spelling] ?? ((path: string) => path);
        const segments = [
          ...files.map((file) => [spell(file)]),
          ...strays.map((file) => [file]),
          ...selection.map(([flag, value]) => [flag, `"${value}"`]),
          ...(reporter === null ? [] : [reporter]),
          ...notTaken,
        ];
        fc.pre(segments.length > 0);
        const shuffled = segments.map((_, index) => segments[(index + order) % segments.length]);
        const entry = `- Generated mutation: run \`vp run e2e run ${shuffled.flat().join(" ")}\`.`;
        const verdict = e2eSelectionOf(e2eArgumentsOf(entry), installed);
        const target = selection.find(([flag]) => flag === "--target")?.[1];
        const uninstalled = target?.split(",").find((engine) => !installed.includes(engine));

        if (notTaken.length > 0) {
          outcomes.notTaken += 1;
          const named = notTaken.map(([option]) => option);
          expect(verdict, entry).toEqual({ why: expect.stringContaining("is no option") });
          expect(named, entry).toContain("why" in verdict ? verdict.why.split(" ")[1] : "");
        } else if (files.length === 0 || strays.length > 0) {
          outcomes.namesNoFile += 1;
          expect(verdict, entry).toEqual({ why: expect.stringContaining("names no e2e file") });
        } else if (uninstalled !== undefined) {
          outcomes.notInstalled += 1;
          expect(verdict, entry).toEqual({
            why: expect.stringContaining(`whose --target ${uninstalled} is no installed engine`),
          });
        } else {
          const listed = listedByTheRunner([...files, ...selection.flat()]);
          if (listed === undefined || listed.length === 0) {
            outcomes.selectsNothing += 1;
            expect(verdict, entry).toEqual({
              why: expect.stringContaining("which selects no test"),
            });
          } else {
            outcomes.selects += 1;
            expect(verdict, entry).toEqual({ files: [...new Set(listed.map(({ file }) => file))] });
          }
        }
      },
    ),
    { numRuns: 40 },
  );

  expect(
    Object.values(outcomes).every((count) => count > 0),
    JSON.stringify(outcomes),
  ).toBe(true);
}, 300_000);
