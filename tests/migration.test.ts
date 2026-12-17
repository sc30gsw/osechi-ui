import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  migrationFile,
  migrationMarkdown,
  migrationProblems,
  type MigrationRow,
  migrationRows,
} from "#/scripts/migration.ts";
import { e2eListing } from "#/tests/support/e2e-listing.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const sourceTests = "apps/*/tests/**/*.test.ts";
function filesE2eListGives(): Set<string> {
  const listings = [
    e2eListing([]),
    e2eListing(["--config", "e2e.dev.config.ts"]),
    e2eListing(["--config", "e2e.storybook.config.ts"]),
    e2eListing(["--config", "e2e.stylex.config.ts"]),
  ];
  const refused = listings.flatMap((listing) => ("refused" in listing ? [listing.refused] : []));
  if (refused.length > 0) throw new Error(`e2e list failed: ${refused.join("\n")}`);
  return new Set(
    listings.flatMap((listing) =>
      "pairs" in listing
        ? listing.pairs.filter(({ kind }) => kind === "test").map(({ file }) => file)
        : [],
    ),
  );
}

const fixtureSource = 'test("kept", () => {});\ntest("moved", () => {});\n';
const fixtureFacts = {
  sourceFiles: ["apps/a/tests/a.test.ts", "apps/b/tests/b.test.ts"],
  sourceText: (file: string) => (file.startsWith("apps/") ? fixtureSource : undefined),
  e2eFiles: new Set(["apps/a/tests/a.e2e.ts"]),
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
  "the migration ledger fails a test file with no row, a split file with a row that names no tests, a row for a file that is gone, a status outside the list, a ported test still in its source, and an e2e file that e2e list does not give",
  { tags: ["rule:migration-md-generated-ledger"] },
  () => {
    expect(migrationProblems(fixtureRows, fixtureFacts)).toEqual([]);
    const problemsWith = (rows: MigrationRow[]) => migrationProblems(rows, fixtureFacts);

    expect(problemsWith(fixtureRows.slice(0, 2))).toEqual([
      "MIGRATION.md: apps/b/tests/b.test.ts has no row. Add one to scripts/migration.ts.",
    ]);
    expect(problemsWith([...fixtureRows.slice(1), { ...ported, tests: undefined }])).toContainEqual(
      expect.stringContaining("has several rows, and one of them names no tests"),
    );
    expect(
      problemsWith([
        ...fixtureRows,
        { source: "apps/c/tests/c.test.ts", status: "todo", note: "" },
      ]),
    ).toContainEqual(expect.stringContaining("names a test file that does not exist"));
    expect(
      problemsWith([
        ...fixtureRows.slice(0, 2),
        { source: "apps/b/tests/b.test.ts", status: JSON.parse('"done"'), note: "" },
      ]),
    ).toContainEqual(
      expect.stringContaining("has a status that is not one of ported, stays, todo"),
    );
    expect(problemsWith([{ ...ported, tests: ["moved"] }, ...fixtureRows.slice(1)])).toContainEqual(
      expect.stringContaining('still finds "moved" in the source'),
    );
    expect(
      problemsWith([{ ...ported, e2e: "apps/a/tests/missing.e2e.ts" }, ...fixtureRows.slice(1)]),
    ).toEqual([
      "MIGRATION.md: the ported row of apps/a/tests/a.test.ts names no e2e file that e2e list gives.",
    ]);
  },
);

test("the migration ledger holds every source test file, each ported test only in e2e, and an e2e file that e2e list gives for each ported row", () => {
  const listed = filesE2eListGives();
  const problems = migrationProblems(migrationRows, {
    sourceFiles: globSync(sourceTests, { cwd: repositoryRoot }).sort(),
    sourceText: (file) =>
      existsSync(join(repositoryRoot, file))
        ? readFileSync(join(repositoryRoot, file), "utf8")
        : undefined,
    e2eFiles: listed,
  });

  expect(listed.size).toBeGreaterThan(0);
  expect(problems).toEqual([]);
}, 120_000);

test(`${migrationFile} is the table the ledger in scripts/migration.ts generates, so the file and the ledger never disagree; node scripts/write-migration.ts writes it`, () => {
  expect(readFileSync(join(repositoryRoot, migrationFile), "utf8")).toBe(migrationMarkdown());
});
