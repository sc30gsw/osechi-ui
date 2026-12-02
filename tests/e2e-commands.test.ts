import { spawnSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import e2eConfig from "#/e2e.config.ts";
import { e2eSelectionOf } from "#/tests/support/e2e-listing.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { mutationEntriesOf } from "#/tests/support/skill-commands.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const e2eFiles = globSync(e2eConfig.tests, { cwd: repositoryRoot }).sort();
const served = "apps/playground/tests/text-input.e2e.ts";
const firstTestLine =
  readFileSync(join(repositoryRoot, served), "utf8")
    .split("\n")
    .findIndex((line) => line.trimStart().startsWith("test(")) + 1;
const notAnE2eFile = ["apps/playground/tests/nothing.e2e.ts", "packages/core/tests/box.test.tsx"];
const runOnlyOptions = [
  ["--repeat-each", "3"],
  ["--retries", "0"],
  ["--workers", "2"],
  ["--trace", "on"],
  ["--output", ".e2e/proof/generated"],
  ["-u"],
  ["--max-failures", "1"],
  ["--reporter", "dot"],
  ["--reporter", "list,junit"],
  ["--reporter=line"],
];
const stateOptions = [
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
  [`vp run e2e run ${served} --repeat-each 3 --retries 0`],
  [`vp run e2e run --trace on ${served} --output .e2e/proof/x`],
  [`vp run e2e run -u ${served}`],
])("`%s` selects the text input's e2e file", (written) => {
  expect(e2eSelectionOf(e2eArgumentsOf(`- Mutation: run \`${written}\`.`))).toEqual({
    files: [served],
  });
});

test.each([
  ["vp run e2e run apps/d/tests/d.e2e.ts", "which names no e2e file"],
  ["vp run e2e run packages/b/tests/b.test.ts", "which names no e2e file"],
  [`vp run e2e run ${served} --last-failed`, "whose --last-failed"],
  [`vp run e2e run ${served} --changed-since origin/main`, "whose --changed-since"],
  [`vp run e2e run ${served} --shard 2/3`, "whose --shard"],
  [`vp run e2e run ${served} --pass-with-no-tests`, "whose --pass-with-no-tests"],
  [`vp run e2e run ${served} --grep "no such title"`, "which selects no test"],
  [`vp run e2e run ${served} --target nowhere`, "which selects no test"],
  ["vp run e2e run --grep border", "which names no e2e file"],
  ["vp run e2e run --repeat-each 3", "which names no e2e file"],
])("`%s` is refused: %s", (written, why) => {
  expect(e2eSelectionOf(e2eArgumentsOf(`- Mutation: run \`${written}\`.`))).toEqual({
    why: expect.stringContaining(why),
  });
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
    files: fc.subarray(e2eFiles),
    strays: fc.subarray(notAnE2eFile),
    spelling: fc.nat({ max: spellings.length - 1 }),
    selection: fc
      .tuple(
        fc.option(fc.constantFrom(...titles, "no such title")),
        fc.option(fc.constantFrom("chromium", "chromium,webkit", "nowhere")),
        fc.option(fc.constantFrom("ported", "nothing")),
      )
      .map(([grep, target, tag]) => [
        ...(grep === null ? [] : [["--grep", grep]]),
        ...(target === null ? [] : [["--target", target]]),
        ...(tag === null ? [] : [["--tag", tag]]),
      ]),
    runOnly: fc.subarray(runOnlyOptions, { maxLength: 3 }),
    state: fc.oneof(
      { weight: 5, arbitrary: fc.constant(null) },
      { weight: 1, arbitrary: fc.constantFrom(...stateOptions) },
    ),
    order: fc.nat({ max: 1000 }),
  });
}

test("for generated e2e mutation commands, the check selects the files e2e list gives for the files and the selection alone, or refuses for the reason the parts give, and every outcome occurs", async (context) => {
  const titles = titleWordsOf();
  const outcomes = { state: 0, namesNoFile: 0, selectsNothing: 0, selects: 0 };

  await assertProperty(
    context,
    fc.property(
      commands(titles),
      ({ files, strays, spelling, selection, runOnly, state, order }) => {
        const spell = spellings[spelling] ?? ((path: string) => path);
        const segments = [
          ...files.map((file) => [spell(file)]),
          ...strays.map((file) => [file]),
          ...selection.map(([flag, value]) => [flag, `"${value}"`]),
          ...runOnly,
          ...(state === null ? [] : [state]),
        ];
        fc.pre(segments.length > 0);
        const shuffled = segments.map((_, index) => segments[(index + order) % segments.length]);
        const entry = `- Generated mutation: run \`vp run e2e run ${shuffled.flat().join(" ")}\`.`;
        const verdict = e2eSelectionOf(e2eArgumentsOf(entry));
        const listed =
          files.length === 0 ? undefined : listedByTheRunner([...files, ...selection.flat()]);

        if (state !== null) {
          outcomes.state += 1;
          expect(verdict, entry).toEqual({ why: expect.stringContaining(`whose ${state[0]}`) });
        } else if (files.length === 0) {
          outcomes.namesNoFile += 1;
          const invalidSelection = listedByTheRunner(selection.flat()) === undefined;
          expect(verdict, entry).toEqual({
            why: expect.stringMatching(
              invalidSelection
                ? /which names no e2e file|which selects no test/
                : /which names no e2e file/,
            ),
          });
        } else if (listed === undefined || listed.length === 0) {
          outcomes.selectsNothing += 1;
          expect(verdict, entry).toEqual({ why: expect.stringContaining("which selects no test") });
        } else {
          outcomes.selects += 1;
          expect(verdict, entry).toEqual({ files: [...new Set(listed.map(({ file }) => file))] });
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
