import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { repositoryRoot } from "#/scripts/repository.ts";

export const migrationFile = "MIGRATION.md";
const ledgerFolder = "scripts/migration";
const migrationStatuses = ["ported", "stays", "todo"] as const;
const rowKeys = ["tests", "status", "e2e", "note"];

type MigrationStatus = (typeof migrationStatuses)[number];

type PortedRow = {
  source: string;
  tests: readonly string[];
  status: "ported";
  e2e: string;
  note: string;
};

export type MigrationRow =
  | PortedRow
  | {
      source: string;
      tests?: readonly string[];
      status: Exclude<MigrationStatus, "ported">;
      e2e?: string;
      note: string;
    };

type Ledger = { rows: readonly MigrationRow[]; problems: readonly string[] };

export function entryOf(source: string): string {
  return `${ledgerFolder}/${source.replace(/\.test\.ts$/, ".json")}`;
}

function sourceOf(entry: string): string {
  return `${entry.slice(ledgerFolder.length + 1).replace(/\.json$/, "")}.test.ts`;
}

function isStatus(value: unknown): value is MigrationStatus {
  return migrationStatuses.some((status) => status === value);
}

function isText(value: unknown): value is string {
  return typeof value === "string";
}

function portedRowOf(
  source: string,
  tests: readonly string[] | undefined,
  e2e: string | undefined,
  note: string,
): PortedRow | string {
  if (tests === undefined || tests.length === 0) {
    return "is ported and names no tests; a ported row names the tests it moved";
  }
  if (e2e === undefined) {
    return "is ported and names no e2e file; a ported row names the e2e file its tests moved to";
  }
  return { source, tests, status: "ported", e2e, note };
}

function rowOf(source: string, value: unknown): MigrationRow | string {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return "is not an object";
  }
  const unknownKeys = Object.keys(value).filter((key) => !rowKeys.includes(key));
  if (unknownKeys.length > 0) {
    return `holds ${unknownKeys.join(", ")}; a row holds only ${rowKeys.join(", ")}, and no count of e2e tests, which e2e list gives`;
  }
  const { tests, status, e2e, note } = Object.fromEntries(
    rowKeys.map((key) => [key, Reflect.get(value, key)]),
  );
  if (!isStatus(status)) return `has a status that is not one of ${migrationStatuses.join(", ")}`;
  if (!isText(note)) return "has no note";
  if (!/\S\s+\S/.test(note)) {
    return `has the note ${JSON.stringify(note)}, fewer than two words; write the note as a sentence`;
  }
  if (e2e !== undefined && !isText(e2e)) return "has an e2e that is not a path";
  if (tests !== undefined && !(Array.isArray(tests) && tests.every(isText))) {
    return "has tests that are not a list of titles";
  }
  if (status === "ported") return portedRowOf(source, tests, e2e, note);
  return {
    source,
    ...(tests === undefined ? {} : { tests }),
    status,
    ...(e2e === undefined ? {} : { e2e }),
    note,
  };
}

export function ledgerOf(entries: readonly { file: string; text: string }[]): Ledger {
  const rows: MigrationRow[] = [];
  const problems: string[] = [];
  for (const { file, text } of entries) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      problems.push(`${file}: ${error instanceof Error ? error.message : String(error)}.`);
      continue;
    }
    if (!Array.isArray(parsed) || parsed.length === 0) {
      problems.push(`${file}: holds no list of rows.`);
      continue;
    }
    for (const [index, value] of parsed.entries()) {
      const row = rowOf(sourceOf(file), value);
      if (typeof row === "string") problems.push(`${file}: row ${index + 1} ${row}.`);
      else rows.push(row);
    }
  }
  rows.sort((one, other) => (one.source < other.source ? -1 : one.source > other.source ? 1 : 0));
  return { rows, problems };
}

export function readLedger(): Ledger {
  return ledgerOf(
    globSync(`${ledgerFolder}/**/*.json`, { cwd: repositoryRoot })
      .sort()
      .map((file) => ({ file, text: readFileSync(join(repositoryRoot, file), "utf8") })),
  );
}

type MigrationFacts = {
  sourceFiles: readonly string[];
  sourceText: (file: string) => string | undefined;
  targets: readonly string[];
  e2eTestsOnEachTarget: (file: string) => Readonly<Record<string, number>> | undefined;
};

export function migrationProblems(
  rows: readonly MigrationRow[],
  { sourceFiles, sourceText, targets, e2eTestsOnEachTarget }: MigrationFacts,
): string[] {
  const rowsOf = (file: string) => rows.filter(({ source }) => source === file);
  const ported = rows.filter((row) => row.status === "ported");
  const said = (listed: readonly { target: string; count: number }[]) =>
    `e2e list gives ${listed.map(({ target, count }) => `${count} on ${target}`).join(", ")}`;
  return [
    ...sourceFiles
      .filter((file) => rowsOf(file).length === 0)
      .map(
        (file) =>
          `${migrationFile}: ${file} has no row. Add ${entryOf(file)} and run node scripts/write-migration.ts.`,
      ),
    ...sourceFiles
      .filter((file) => rowsOf(file).length > 1 && rowsOf(file).some(({ tests }) => !tests))
      .map(
        (file) =>
          `${migrationFile}: ${file} has several rows, and one of them names no tests. Give each row the titles it holds.`,
      ),
    ...rows.flatMap((row) => {
      const where = `${migrationFile}: the ${row.status} row of ${row.source}`;
      const text = sourceText(row.source);
      if (!sourceFiles.includes(row.source) || text === undefined) {
        return [`${where} names a test file that does not exist.`];
      }
      return (row.tests ?? []).flatMap((title) => {
        const present = text.includes(title);
        if (row.status === "ported" && present) {
          return [
            `${where} still finds "${title}" in the source. A ported test leaves the old runner in the same change.`,
          ];
        }
        return row.status !== "ported" && !present
          ? [`${where} names "${title}", which the source does not hold.`]
          : [];
      });
    }),
    ...[...Map.groupBy(ported, ({ e2e }) => e2e)].flatMap(([file, portedTo]) => {
      const where = `${migrationFile}: the ported rows name ${file}`;
      const counts = e2eTestsOnEachTarget(file);
      if (counts === undefined) return [`${where}, where e2e list finds no test.`];
      const listed = targets.map((target) => ({ target, count: counts[target] ?? 0 }));
      const moved = portedTo.reduce((sum, { tests }) => sum + tests.length, 0);
      return [
        ...(new Set(listed.map(({ count }) => count)).size > 1
          ? [`${where}, whose tests differ by target: ${said(listed)}.`]
          : []),
        ...(listed.some(({ count }) => count < moved)
          ? [
              `${migrationFile}: the ported rows move ${moved} of their tests to ${file}, but ${said(listed)}.`,
            ]
          : []),
      ];
    }),
  ];
}

const header = [
  "# Migration to e2e",
  "",
  "This file is generated by `node scripts/write-migration.ts` from the ledger in `scripts/migration`, one JSON entry for each Vitest test file under `apps/*/tests` at its path with `.json` for `.test.ts`; edit the entry there. The ledger keeps no count of e2e tests, which `vp run e2e list` gives with `--config` for each of `e2e.config.ts`, `e2e.dev.config.ts`, `e2e.agents.config.ts`, `e2e.storybook.config.ts` and `e2e.stylex.config.ts`. `tests/migration.test.ts` fails when the ledger and the repository drift, and when a ported row's e2e file lists, on a target, fewer tests than the ported rows name for it.",
  "",
  "Source: Playwright driven directly from Vitest, in `apps/playground/tests`, `apps/stylex-consumer/tests` and `apps/storybook/tests/storybook-interface.test.ts`, with their helpers in `tests/support` (guide: https://e2e.com/docs/migrate/playwright.md, engine: https://e2e.com/docs/web.md)",
  "e2e: `e2e.config.ts`, tests `apps/playground/tests/**/*.e2e.ts` in its first level, `e2e.dev.config.ts`, tests `apps/playground/tests/dev/**/*.e2e.ts` except the agent replays, and `e2e.agents.config.ts`, tests `apps/playground/tests/dev/*-agent.model.e2e.ts`",
  "Start dependencies: none; `vp run test:e2e` builds the packages, and each target's `app.command` starts the built playground with `node dist/server/node.js` on a free port",
  "Run old: `vp test <file>`",
  "Run new: `vp run test:e2e`, or `vp run build:packages` and then `vp run e2e run <file>`, `vp run e2e:dev` and `vp run e2e:agents`",
  "Harness: done, smoke `apps/playground/tests/text-input.e2e.ts` on every engine `enginesToVerify()` gives",
  "Defect check: on",
  "",
  "A ported test leaves the old runner in the same change. The repository allows no code comments, so a ported file does not name its source; this table does.",
  "",
];

const helpers = [
  "## Shared helpers",
  "",
  "| Source | e2e | Used by |",
  "| --- | --- | --- |",
  "| tests/support/global-setup.ts, which starts the playground | `app.command` of each target in `e2e.config.ts` | every e2e test |",
  "| tests/support/served-app.ts `inEveryEngine()` | one target per engine of `enginesToVerify()` in `e2e.config.ts` | every e2e test |",
  "| apps/playground/tests/support/opening.ts `opened()` until `hydrated` | apps/playground/tests/support/e2e-playground.ts `openedHydrated()`, with apps/playground/tests/support/readiness.ts, which both share | every e2e test |",
  "| the console listening of opening.ts and console-check.ts | tests/support/console-recorder.ts, an init script whose records the `hydrated` fixture checks after each test, matched against `reportsToTheConsole` as `opened` matches | every e2e test |",
  "| apps/playground/tests/support/playground.ts `openPage()` and `computed()` | the `expected` and `styleOf` fixtures of e2e-playground.ts, with apps/playground/tests/support/targets.ts | text-input |",
  "| scripts/expected-values.ts `expectedValues()` | the same function, given each runner's reader | text-input |",
  "| tests/support/server-process.ts | tests/support/server-supervisor.ts, which `app.command` of each development target runs so stdout, stderr and their order are separate files | dev-diagnostics |",
  "",
];

const gaps = [
  "## Gaps",
  "",
  "- `web()` takes no `javaScriptEnabled`, and the guide does not list it, so every test that opens a page with scripts off stays in the old runner.",
  "- `page.on('console')` and `page.on('pageerror')` are \"Planned\" in the guide. An init script records `console.error`, `console.warn`, uncaught errors, unhandled rejections, resources that fail to load and refusals of the page's content security policy. A message the browser itself logs for any other reason reaches only the old runner.",
  "- `locator.evaluate()` is \"Planned\". `styleOf` numbers the page's elements, asks the runner's own `getByRole` or `getByText` for the number of the one element it finds, and reads the computed style of that element.",
  "- e2e saves a screenshot of every failed test under `.e2e/results/<test>/attempt-<n>/screenshots`, and no option turns it off. `.e2e` is ignored by git. CI uploads `.e2e/results` when an e2e job fails, so a test must keep every secret off the page.",
  "- When a test fails, e2e's capture of the failed screen asks Playwright for a screenshot. On WebKit that screenshot injects `<style>body {}</style>` with no nonce. The playground's policy names the hash of that stylesheet, so the capture does not log a refusal.",
  "- e2e sends anonymous telemetry unless `E2E_TELEMETRY_DISABLED=1` is set, which the root `e2e` script does: run it as `vp run e2e <command>`.",
  "- Generated sequences with fast-check port to e2e. `expect.poll` needs Vitest's defaults, timeout 1000 ms and a 50 ms interval, passed explicitly because e2e defaults differ.",
  "- Stateful model replays port to e2e serial groups, whose members share one ordered session. The first member opens the app through `app.open` before the live Playwright page exists, then `opened` performs the same hydration-checked navigation.",
  "",
  "## Next",
  "",
  "None.",
];

function cell(text: string): string {
  return text === "" ? "-" : text.replaceAll("|", "\\|");
}

export function migrationMarkdown(rows: readonly MigrationRow[]): string {
  const table = [
    "| Source | Tests | Status | e2e | Notes |",
    "| --- | --- | --- | --- | --- |",
    ...rows
      .map((row) =>
        [
          row.source,
          row.tests?.map((title) => `"${title}"`).join("; ") ?? "all",
          row.status,
          row.e2e ?? "",
          row.note,
        ]
          .map(cell)
          .join(" | "),
      )
      .map((line) => `| ${line} |`),
    "",
  ];
  return [...header, ...table, ...helpers, ...gaps, ""].join("\n");
}
