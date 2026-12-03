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

const installedEngines = enginesToVerify();
const firstEngine = installedEngines[0] ?? "chromium";
const secondEngine = installedEngines[1] ?? firstEngine;
const validTargets =
  installedEngines.length > 1
    ? [firstEngine, `${firstEngine},${secondEngine}`, secondEngine]
    : [firstEngine];
const e2eFiles = globSync(e2eConfig.tests, { cwd: repositoryRoot }).sort();
const served = "apps/playground/tests/text-input.e2e.ts";
const recorder = "apps/playground/tests/console-recorder.e2e.ts";
const firstTestLine =
  readFileSync(join(repositoryRoot, served), "utf8")
    .split("\n")
    .findIndex((line) => line.trimStart().startsWith("test(")) + 1;
const nonE2eFiles = ["apps/playground/tests/nothing.e2e.ts", "packages/core/tests/box.test.tsx"];
const directoryWords = [".", "apps/playground/tests"];
const directories = new Set(directoryWords);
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
  return e2eSelectionOf(e2eArgumentsOf(`- Mutation: run \`${written}\`.`));
}

function gateProblems(written: string): string[] {
  return mutationCommandProblems("fixture", `- Mutation: run \`${written}\`.`, [], () => "");
}

const shippedReporters = ["list", "dot", "line", "json", "junit", "markdown", "ctrf"];

test.each([
  [`vp run e2e run ${served}:${firstTestLine}`, [served]],
  ["vp run e2e run text-input", [served]],
  ['vp run e2e run "apps/**/text-*.e2e.ts"', [served]],
  ...shippedReporters.map((reporter): [string, string[]] => [
    `vp run e2e run ${served} --reporter ${reporter}`,
    [served],
  ]),
  [`vp run e2e run ${served} --reporter list,junit`, [served]],
  [`vp run e2e run --reporter=line ${served}`, [served]],
  [`vp run e2e run ${served} --target ${firstEngine}`, [served]],
  [`vp run e2e run ${served} --grep "keyboard focus"`, [served]],
  [`vp run e2e run ${served} --grep="keyboard focus"`, [served]],
  [`vp run e2e run ${served} --grep='keyboard focus'`, [served]],
  [`vp run e2e run ${served} --target ${firstEngine} --target ${secondEngine}`, [served]],
  [
    `vp run e2e run ${recorder} ${served} --grep "records a warning" --grep "keyboard focus"`,
    [recorder, served],
  ],
  [
    `vp run e2e run ${recorder} ${served} --grep "keyboard focus" --grep "records a warning"`,
    [recorder, served],
  ],
])("the mutation-command gate takes `%s`", (written, files) => {
  expect(gateProblems(written)).toEqual([]);
  expect(selectionOf(written)).toEqual({ files });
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
  [`vp run e2e run ${served} --target`, "whose --target has no value"],
  [`vp run e2e run ${served} --grep`, "whose --grep has no value"],
  [`vp run e2e run ${served} --reporter`, "whose --reporter has no value"],
  [`vp run e2e run ${served} --grep "no such title"`, "which selects no test"],
  [`vp run e2e run ${served} --target nowhere`, "UNKNOWN_TARGET"],
  [`vp run e2e run ${served} --target nowhere --target ${firstEngine}`, "UNKNOWN_TARGET"],
  [`vp run e2e run ${served} --target ${firstEngine} --target nowhere`, "UNKNOWN_TARGET"],
  [`vp run e2e run ${served} --reporter bogus`, "whose --reporter bogus is no reporter e2e ships"],
  [`vp run e2e run ${served} --reporter=html`, "whose --reporter html is no reporter e2e ships"],
  [
    `vp run e2e run ${served} --reporter dot,html`,
    "whose --reporter html is no reporter e2e ships",
  ],
  ["vp run e2e run --grep border", "which names no e2e file"],
  ["vp run e2e run .", "whose . is a directory"],
  ["vp run e2e run apps", "whose apps is a directory"],
  ["vp run e2e run ./apps/playground/tests/", "whose ./apps/playground/tests/ is a directory"],
  [`vp run e2e run apps --grep "keyboard focus"`, "whose apps is a directory"],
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
      { weight: 3, arbitrary: fc.subarray(e2eFiles, { minLength: 1 }) },
      { weight: 1, arbitrary: fc.constant<string[]>([]) },
    ),
    strays: fc.oneof(
      { weight: 4, arbitrary: fc.constant<string[]>([]) },
      { weight: 1, arbitrary: fc.subarray(nonE2eFiles, { minLength: 1 }) },
      { weight: 1, arbitrary: fc.subarray(directoryWords, { minLength: 1 }) },
    ),
    spelling: fc.nat({ max: spellings.length - 1 }),
    greps: fc.array(
      fc.oneof(
        { weight: 1, arbitrary: fc.constantFrom(...titles) },
        { weight: 1, arbitrary: fc.constant("no such title") },
      ),
      { maxLength: 2 },
    ),
    targets: fc.array(
      fc.oneof(
        { weight: 2, arbitrary: fc.constantFrom(...validTargets) },
        { weight: 1, arbitrary: fc.constant("nowhere") },
      ),
      { maxLength: 2 },
    ),
    reporter: fc.option(
      fc.oneof(
        {
          weight: 3,
          arbitrary: fc.constantFrom(
            ["--reporter", "dot"],
            ["--reporter=line"],
            ["--reporter", "list,junit"],
          ),
        },
        {
          weight: 1,
          arbitrary: fc.constantFrom(
            ["--reporter", "bogus"],
            ["--reporter=html"],
            ["--reporter", "dot,html"],
          ),
        },
      ),
      { freq: 2 },
    ),
    notTaken: fc.oneof(
      { weight: 7, arbitrary: fc.constant<string[][]>([]) },
      { weight: 1, arbitrary: fc.subarray(optionsNotTaken, { minLength: 1, maxLength: 2 }) },
    ),
    order: fc.nat({ max: 1000 }),
  });
}

type GeneratedCommand = ReturnType<typeof commands> extends fc.Arbitrary<infer T> ? T : never;

const plain: GeneratedCommand = {
  files: [served],
  strays: [],
  spelling: 0,
  greps: [],
  targets: [],
  reporter: null,
  notTaken: [],
  order: 0,
};
const everyOutcome: [GeneratedCommand][] = (
  [
    { ...plain, notTaken: [["--last-failed"]] },
    { ...plain, reporter: ["--reporter", "bogus"] },
    { ...plain, files: [], greps: ["keyboard focus"] },
    { ...plain, files: [], strays: ["apps/playground/tests/nothing.e2e.ts"] },
    { ...plain, strays: ["."] },
    { ...plain, targets: ["nowhere"] },
    { ...plain, greps: ["no such title"] },
    plain,
  ] satisfies GeneratedCommand[]
).map((example) => [example]);

test(
  "for generated e2e mutation commands, the check refuses any option but --target, --grep and --reporter and any reporter e2e does not ship, and otherwise selects the files e2e list gives for the files, every --target and every --grep, or refuses for the reason the parts give, and every outcome occurs",
  { tags: ["rule:rules-browser-node-story"], timeout: 300_000 },
  async (context) => {
    const titles = titleWordsOf();
    const outcomes = {
      notTaken: 0,
      unknownReporter: 0,
      namesNoFile: 0,
      notAnE2eFile: 0,
      directory: 0,
      unknownTarget: 0,
      selectsNothing: 0,
      selects: 0,
    };

    await assertProperty(
      context,
      fc.property(
        commands(titles),
        ({ files, strays, spelling, greps, targets, reporter, notTaken, order }) => {
          const spell = spellings[spelling] ?? ((path: string) => path);
          const selection = [
            ...greps.map((grep) => ["--grep", grep]),
            ...targets.map((target) => ["--target", target]),
          ];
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
          const verdict = e2eSelectionOf(e2eArgumentsOf(entry));
          const reporterIds = reporter?.join("=").split("=").at(-1)?.split(",") ?? [];

          const positional = [...files, ...strays];
          const reporterRefused = reporterIds.find((id) => !shippedReporters.includes(id));

          if (notTaken.length > 0 || reporterRefused !== undefined) {
            if (notTaken.length === 0) outcomes.unknownReporter += 1;
            else outcomes.notTaken += 1;
            expect(verdict, entry).toEqual({
              refusal: expect.toBeOneOf([
                ...notTaken.map(([option]) => ({ kind: "optionNotTaken", option })),
                ...(reporterRefused === undefined
                  ? []
                  : [{ kind: "reporterNotShipped", reporter: reporterRefused }]),
              ]),
            });
          } else if (positional.length === 0) {
            outcomes.namesNoFile += 1;
            expect(verdict, entry).toEqual({ refusal: { kind: "namesNoFile" } });
          } else if (strays.some((stray) => directories.has(stray))) {
            outcomes.directory += 1;
            expect(verdict, entry).toEqual({
              refusal: {
                kind: "directory",
                word: expect.toBeOneOf(strays.filter((stray) => directories.has(stray))),
              },
            });
          } else if (strays.length > 0) {
            outcomes.notAnE2eFile += 1;
            expect(verdict, entry).toEqual({
              refusal: { kind: "notAnE2eFile", word: expect.toBeOneOf(strays) },
            });
          } else {
            const writtenFiles = files.map((file) => spell(file).replace(/^"|"$/g, ""));
            const listed = listedByTheRunner([...writtenFiles, ...selection.flat()]);
            if (listed === undefined || listed.length === 0) {
              if (targets.includes("nowhere")) outcomes.unknownTarget += 1;
              else outcomes.selectsNothing += 1;
              expect(verdict, entry).toEqual({
                refusal: expect.toBeOneOf([
                  { kind: "listRefused", said: expect.any(String) },
                  { kind: "selectsNothing" },
                ]),
              });
              if (targets.includes("nowhere")) {
                expect(verdict, entry).toEqual({
                  refusal: { kind: "listRefused", said: expect.stringContaining("UNKNOWN_TARGET") },
                });
              }
            } else {
              outcomes.selects += 1;
              expect(verdict, entry).toEqual({
                files: [...new Set(listed.map(({ file }) => file))],
              });
            }
          }
        },
      ),
      { numRuns: 60, examples: everyOutcome },
    );

    expect(
      Object.values(outcomes).every((count) => count > 0),
      JSON.stringify(outcomes),
    ).toBe(true);
  },
);
