import { globSync } from "node:fs";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import e2eConfig from "#/e2e.config.ts";
import { e2eListing, e2eSelectionOf } from "#/tests/support/e2e-listing.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { mutationEntriesOf } from "#/tests/support/skill-commands.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const e2eFiles = globSync(e2eConfig.tests, { cwd: repositoryRoot }).sort();
const notAnE2eFile = ["apps/playground/tests/nothing.e2e.ts", "packages/core/tests/box.test.tsx"];
const runOnlyOptions = [
  ["--repeat-each", "3"],
  ["--retries", "0"],
  ["--workers", "2"],
  ["--trace", "on"],
  ["--output", ".e2e/proof/generated"],
  ["-u"],
  ["--max-failures", "1"],
];
const stateOptions = [
  ["--last-failed"],
  ["--shard", "1/2"],
  ["--changed-since", "origin/main"],
  ["--pass-with-no-tests"],
];

function titleWordsOf(): string[] {
  const listing = e2eListing([]);
  if ("refused" in listing) throw new Error(`e2e list failed: ${listing.refused}`);
  return [...new Set(listing.pairs.map(({ title }) => title.split(" ").slice(0, 2).join(" ")))];
}

const written = fc.constantFrom(
  (path: string) => path,
  (path: string) => `./${path}`,
  (path: string) => `"${path}"`,
);

function commands(titles: readonly string[]) {
  return fc.record({
    files: fc.subarray([...e2eFiles, ...notAnE2eFile]),
    spelling: written,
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
    runOnly: fc.subarray(runOnlyOptions),
    state: fc.option(fc.constantFrom(...stateOptions), { freq: 4 }),
    order: fc.integer({ min: 0, max: 1000 }),
  });
}

test("for generated e2e mutation commands, of files written plain, with ./ or quoted, title, target and tag selections, options only run takes, and options that select by the state of a run, the check selects exactly the files e2e list gives for the selection, or says why it refuses", async (context) => {
  const titles = titleWordsOf();

  await assertProperty(
    context,
    fc.property(commands(titles), ({ files, spelling, selection, runOnly, state, order }) => {
      const quotedSelection = selection.map(([flag, value]) => [flag, `"${value}"`]);
      const segments = [
        ...files.map((file) => [spelling(file)]),
        ...quotedSelection,
        ...runOnly,
        ...(state === null ? [] : [state]),
      ];
      fc.pre(segments.length > 0);
      const shuffled = segments.map((_, index) => segments[(index + order) % segments.length]);
      const entry = `- Generated mutation: run \`vp run e2e run ${shuffled.flat().join(" ")}\`.`;
      const [command] = mutationEntriesOf(entry)[0]?.commands ?? [];
      if (command?.runner !== "e2e") throw new Error(`${entry} gives no e2e command.`);
      const oracle = e2eListing([...files, ...selection.flat()]);
      const selected =
        "refused" in oracle ? [] : [...new Set(oracle.pairs.map(({ file }) => file))];

      const verdict = e2eSelectionOf(command.args);

      if (state !== null) {
        expect(verdict, entry).toEqual({ why: expect.stringContaining(`whose ${state[0]}`) });
      } else if (selected.length === 0) {
        expect(verdict, entry).toEqual({ why: expect.stringContaining("which selects no test") });
      } else if (files.length === 0) {
        expect(verdict, entry).toEqual({ why: expect.stringContaining("which names no e2e file") });
      } else {
        expect(verdict, entry).toEqual({ files: selected });
      }
    }),
    { numRuns: 30 },
  );
}, 240_000);
