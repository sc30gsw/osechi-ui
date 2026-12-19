import {
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  entryOf,
  ledgerOf,
  migrationFile,
  migrationMarkdown,
  migrationProblems,
  type MigrationRow,
  readLedger,
} from "#/scripts/migration.ts";
import { type E2eListing, e2eListing } from "#/tests/support/e2e-listing.ts";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { assertProperty } from "#/tests/support/properties.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const sourceTests = "apps/*/tests/**/*.test.ts";
function everyE2eListing(): E2eListing {
  const listings = [
    e2eListing([]),
    e2eListing(["--config", "e2e.dev.config.ts"]),
    e2eListing(["--config", "e2e.storybook.config.ts"]),
    e2eListing(["--config", "e2e.stylex.config.ts"]),
  ];
  const refused = listings.flatMap((listing) => ("refused" in listing ? [listing.refused] : []));
  if (refused.length > 0) return { refused: refused.join("\n") };
  return {
    pairs: listings.flatMap((listing) => ("pairs" in listing ? listing.pairs : [])),
  };
}

function e2eTestsOfEachFile(
  listing: E2eListing = everyE2eListing(),
): Map<string, Record<string, number>> {
  if ("refused" in listing) throw new Error(`e2e list failed: ${listing.refused}`);
  const counted = new Map<string, Record<string, number>>();
  for (const { file, target } of listing.pairs.filter(({ kind }) => kind === "test")) {
    const counts = counted.get(file) ?? {};
    counts[target] = (counts[target] ?? 0) + 1;
    counted.set(file, counts);
  }
  return counted;
}

const fixtureSource = 'test("kept", () => {});\ntest("moved", () => {});\n';
const fixtureE2e: Record<string, Record<string, number>> = {
  "apps/a/tests/a.e2e.ts": { chromium: 2, webkit: 2 },
  "apps/a/tests/uneven.e2e.ts": { chromium: 2, webkit: 1 },
  "apps/a/tests/chromium-only.e2e.ts": { chromium: 3 },
};
const fixtureFacts = {
  sourceFiles: ["apps/a/tests/a.test.ts", "apps/b/tests/b.test.ts"],
  sourceText: (file: string) => (file.startsWith("apps/") ? fixtureSource : undefined),
  targets: ["chromium", "webkit"],
  e2eTestsOnEachTarget: (file: string) => fixtureE2e[file],
};
const ported: MigrationRow = {
  source: "apps/a/tests/a.test.ts",
  tests: ["gone"],
  status: "ported",
  e2e: "apps/a/tests/a.e2e.ts",
  note: "",
};
const fixtureRows: MigrationRow[] = [
  ported,
  { source: "apps/a/tests/a.test.ts", tests: ["kept"], status: "stays", note: "" },
  { source: "apps/b/tests/b.test.ts", status: "todo", note: "" },
];

test(
  "the migration ledger fails a test file with no row, a split file with a row that names no tests, a row for a file that is gone, a ported test still in its source, an e2e file that does not exist, an e2e file whose tests differ by target or that a target does not list, and an e2e file that lists fewer tests than the ported rows name, each once per e2e file",
  { tags: ["rule:migration-md-generated-ledger"] },
  () => {
    expect(migrationProblems(fixtureRows, fixtureFacts)).toEqual([]);
    const problemsWith = (rows: MigrationRow[]) => migrationProblems(rows, fixtureFacts);

    expect(problemsWith(fixtureRows.slice(0, 2))).toEqual([
      "MIGRATION.md: apps/b/tests/b.test.ts has no row. Add scripts/migration/apps/b/tests/b.json and run node scripts/write-migration.ts.",
    ]);
    expect(
      problemsWith([
        ...fixtureRows.slice(1),
        { source: "apps/a/tests/a.test.ts", status: "todo", note: "" },
      ]),
    ).toContainEqual(expect.stringContaining("has several rows, and one of them names no tests"));
    expect(
      problemsWith([
        ...fixtureRows,
        { source: "apps/c/tests/c.test.ts", status: "todo", note: "" },
      ]),
    ).toContainEqual(expect.stringContaining("names a test file that does not exist"));
    expect(problemsWith([{ ...ported, tests: ["moved"] }, ...fixtureRows.slice(1)])).toContainEqual(
      expect.stringContaining('still finds "moved" in the source'),
    );
    expect(
      problemsWith([{ ...ported, e2e: "apps/a/tests/missing.e2e.ts" }, ...fixtureRows.slice(1)]),
    ).toEqual([
      "MIGRATION.md: the ported rows name apps/a/tests/missing.e2e.ts, where e2e list finds no test.",
    ]);
    expect(
      problemsWith([{ ...ported, e2e: "apps/a/tests/uneven.e2e.ts" }, ...fixtureRows.slice(1)]),
    ).toEqual([
      "MIGRATION.md: the ported rows name apps/a/tests/uneven.e2e.ts, whose tests differ by target: e2e list gives 2 on chromium, 1 on webkit.",
    ]);
    expect(
      problemsWith([
        { ...ported, e2e: "apps/a/tests/chromium-only.e2e.ts" },
        ...fixtureRows.slice(1),
      ]),
    ).toEqual([
      "MIGRATION.md: the ported rows name apps/a/tests/chromium-only.e2e.ts, whose tests differ by target: e2e list gives 3 on chromium, 0 on webkit.",
      "MIGRATION.md: the ported rows move 1 of their tests to apps/a/tests/chromium-only.e2e.ts, but e2e list gives 3 on chromium, 0 on webkit.",
    ]);
    expect(
      problemsWith([
        { ...ported, e2e: "apps/a/tests/chromium-only.e2e.ts" },
        fixtureRows[1],
        {
          ...ported,
          source: "apps/b/tests/b.test.ts",
          tests: ["went"],
          e2e: "apps/a/tests/chromium-only.e2e.ts",
        },
      ]),
    ).toEqual([
      "MIGRATION.md: the ported rows name apps/a/tests/chromium-only.e2e.ts, whose tests differ by target: e2e list gives 3 on chromium, 0 on webkit.",
      "MIGRATION.md: the ported rows move 2 of their tests to apps/a/tests/chromium-only.e2e.ts, but e2e list gives 3 on chromium, 0 on webkit.",
    ]);
    expect(
      problemsWith([
        { ...ported, tests: ["gone", "left"] },
        fixtureRows[1],
        { ...ported, source: "apps/b/tests/b.test.ts", tests: ["went"] },
      ]),
    ).toEqual([
      "MIGRATION.md: the ported rows move 3 of their tests to apps/a/tests/a.e2e.ts, but e2e list gives 2 on chromium, 2 on webkit.",
    ]);
  },
);

test(
  "the ledger reads one entry per source file, its source from the entry's path, and fails an entry that is not JSON, holds no rows, or has a row with a status outside the list, no note, a note of fewer than two words, or a key it does not know, such as a count of e2e tests, and a ported row that names no tests or no e2e file",
  { tags: ["rule:migration-md-generated-ledger"] },
  () => {
    const entry = (rows: unknown) => ({
      file: "scripts/migration/apps/a/tests/a.json",
      text: JSON.stringify(rows),
    });
    expect(ledgerOf([entry([{ status: "stays", note: "kept as is" }])])).toEqual({
      rows: [{ source: "apps/a/tests/a.test.ts", status: "stays", note: "kept as is" }],
      problems: [],
    });
    expect(
      ledgerOf([
        {
          file: "scripts/migration/apps/b/tests/b.json",
          text: '[{"status":"todo","note":"not yet moved"}]',
        },
        entry([{ status: "stays", note: "kept as is" }]),
      ]).rows.map(({ source }) => source),
    ).toEqual(["apps/a/tests/a.test.ts", "apps/b/tests/b.test.ts"]);
    expect(entryOf("apps/a/tests/a.test.ts")).toBe("scripts/migration/apps/a/tests/a.json");

    const problemOf = (text: string) =>
      ledgerOf([{ file: "scripts/migration/apps/a/tests/a.json", text }]).problems;
    expect(problemOf("[")).toEqual([
      expect.stringMatching(/^scripts\/migration\/apps\/a\/tests\/a\.json: /),
    ]);
    expect(problemOf("[]")).toEqual([
      "scripts/migration/apps/a/tests/a.json: holds no list of rows.",
    ]);
    expect(problemOf('[{"status":"done","note":""}]')).toEqual([
      "scripts/migration/apps/a/tests/a.json: row 1 has a status that is not one of ported, stays, todo.",
    ]);
    expect(problemOf('[{"status":"stays"}]')).toEqual([
      "scripts/migration/apps/a/tests/a.json: row 1 has no note.",
    ]);
    for (const note of ["notPlaywright", "", "   ", "x "]) {
      expect(problemOf(JSON.stringify([{ status: "stays", note }]))).toEqual([
        `scripts/migration/apps/a/tests/a.json: row 1 has the note ${JSON.stringify(note)}, fewer than two words; write the note as a sentence.`,
      ]);
    }
    for (const row of [
      { status: "ported", e2e: "x.e2e.ts", tests: [], note: "moved whole" },
      { status: "ported", e2e: "x.e2e.ts", note: "moved whole" },
    ]) {
      expect(problemOf(JSON.stringify([row]))).toEqual([
        "scripts/migration/apps/a/tests/a.json: row 1 is ported and names no tests; a ported row names the tests it moved.",
      ]);
    }
    expect(problemOf('[{"status":"ported","tests":["gone"],"note":"moved to e2e"}]')).toEqual([
      "scripts/migration/apps/a/tests/a.json: row 1 is ported and names no e2e file; a ported row names the e2e file its tests moved to.",
    ]);
    expect(
      problemOf(
        '[{"status":"ported","e2e":"apps/a/tests/a.e2e.ts","e2eTestsPerTarget":2,"note":""}]',
      ),
    ).toEqual([
      "scripts/migration/apps/a/tests/a.json: row 1 holds e2eTestsPerTarget; a row holds only tests, status, e2e, note, and no count of e2e tests, which e2e list gives.",
    ]);
  },
);

test("the migration ledger holds every source test file, each ported test only in e2e, and each ported row's e2e file with the same number of tests on every engine enginesToVerify gives, no fewer than the ported rows name, as e2e list gives them", () => {
  const counted = e2eTestsOfEachFile();
  const { rows, problems } = readLedger();

  expect(counted.size).toBeGreaterThan(0);
  expect([
    ...problems,
    ...migrationProblems(rows, {
      sourceFiles: globSync(sourceTests, { cwd: repositoryRoot }).sort(),
      sourceText: (file) =>
        existsSync(join(repositoryRoot, file))
          ? readFileSync(join(repositoryRoot, file), "utf8")
          : undefined,
      targets: enginesToVerify(),
      e2eTestsOnEachTarget: (file) => counted.get(file),
    }),
  ]).toEqual([]);
}, 120_000);

test(`${migrationFile} is the table node scripts/write-migration.ts writes from the ledger in scripts/migration, so the file and the ledger never disagree`, () => {
  expect(
    readFileSync(join(repositoryRoot, migrationFile), "utf8"),
    `${migrationFile} is not what node scripts/write-migration.ts writes from the ledger in scripts/migration. Run it.`,
  ).toBe(migrationMarkdown(readLedger().rows));
});

test("no note of the ledger is a bare identifier, such as the name of a note constant written as a string", () => {
  expect(readLedger().rows.filter(({ note }) => /^[A-Za-z_$][\w$]*$/.test(note))).toEqual([]);
});

type Declared =
  | { kind: "test"; mode: "runs" | "skipped" | "todo"; tags: readonly string[] }
  | { kind: "describe"; tags: readonly string[]; children: readonly Declared[] };

const tagsOf = fc.subarray(["smoke", "slow", "ported"]);
const { declared } = fc.letrec<{ declared: Declared }>((tie) => ({
  declared: fc.oneof(
    { depthSize: "small", withCrossShrink: true },
    fc.record({
      kind: fc.constant("test" as const),
      mode: fc.constantFrom("runs" as const, "skipped" as const, "todo" as const),
      tags: tagsOf,
    }),
    fc.record({
      kind: fc.constant("describe" as const),
      tags: tagsOf,
      children: fc.array(tie("declared"), { maxLength: 3 }),
    }),
  ),
}));

type Branches = Record<
  | "runs"
  | "skipped"
  | "todo"
  | "taggedTest"
  | "taggedDescribe"
  | "nested"
  | "twoFiles"
  | "twoTargets",
  number
>;

function countBranches(nodes: readonly Declared[], branches: Branches, depth = 0): void {
  for (const node of nodes) {
    if (node.kind === "test") {
      branches[node.mode] += 1;
      if (node.tags.length > 0 && node.mode !== "todo") branches.taggedTest += 1;
    } else {
      if (node.tags.length > 0) branches.taggedDescribe += 1;
      if (depth > 0) branches.nested += 1;
      countBranches(node.children, branches, depth + 1);
    }
  }
}

function testsIn(nodes: readonly Declared[]): number {
  return nodes.reduce((sum, node) => sum + (node.kind === "test" ? 1 : testsIn(node.children)), 0);
}

function sourceOf(nodes: readonly Declared[], path: string): string {
  return nodes
    .map((node, index) => {
      const title = JSON.stringify(`${path}${index}`);
      const tagged = node.tags.length === 0 ? {} : { tags: node.tags };
      if (node.kind === "describe") {
        return `describe(${title}, ${JSON.stringify(tagged)}, () => {\n${sourceOf(node.children, `${path}${index}.`)}\n});`;
      }
      if (node.mode === "todo") return `test.todo(${title});`;
      const options = node.mode === "skipped" ? { ...tagged, skip: true } : tagged;
      return `test(${title}, ${JSON.stringify(options)}, async () => {});`;
    })
    .join("\n");
}

test("the ledger counts every test e2e list gives for a file on each target, for generated files of nested describes, tags, skipped tests and todos", async (context) => {
  const cache = join(repositoryRoot, "node_modules/.cache");
  mkdirSync(cache, { recursive: true });
  const folder = mkdtempSync(join(cache, "e2e-ledger-"));
  const branches: Branches = {
    runs: 0,
    skipped: 0,
    todo: 0,
    taggedTest: 0,
    taggedDescribe: 0,
    nested: 0,
    twoFiles: 0,
    twoTargets: 0,
  };
  try {
    await assertProperty(
      context,
      fc.property(
        fc.array(fc.array(declared, { maxLength: 4 }), { minLength: 1, maxLength: 2 }),
        fc.integer({ min: 1, max: 3 }),
        (files, targetCount) => {
          for (const entry of globSync("*", { cwd: folder })) rmSync(join(folder, entry));
          const targets = Array.from({ length: targetCount }, (_, index) => `t${index}`);
          writeFileSync(
            join(folder, "e2e.config.ts"),
            `import { web } from "@e2e-dev/web";\nexport default { tests: "*.e2e.ts", targets: ${JSON.stringify(targets)}.map((name) => ({ name, engine: web({ browser: "chromium" }), app: { url: "http://127.0.0.1:1" } })) };\n`,
          );
          for (const [index, nodes] of files.entries()) {
            writeFileSync(
              join(folder, `f${index}.e2e.ts`),
              `import { describe, test } from "@e2e-dev/web";\n${sourceOf(nodes, "")}\n`,
            );
          }
          const expected = new Map(
            files.flatMap((nodes, index) =>
              testsIn(nodes) === 0
                ? []
                : [
                    [
                      `f${index}.e2e.ts`,
                      Object.fromEntries(targets.map((target) => [target, testsIn(nodes)])),
                    ] as const,
                  ],
            ),
          );
          const args = ["--config", join(folder, "e2e.config.ts"), "--pass-with-no-tests"];

          expect(e2eTestsOfEachFile(e2eListing(args))).toEqual(expected);
          for (const nodes of files) countBranches(nodes, branches);
          if (files.length > 1) branches.twoFiles += 1;
          if (targetCount > 1) branches.twoTargets += 1;
        },
      ),
      { numRuns: 25 },
    );
    expect(
      Object.values(branches).every((count) => count > 0),
      JSON.stringify(branches),
    ).toBe(true);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 180_000);
