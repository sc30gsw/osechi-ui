export const migrationFile = "MIGRATION.md";
const migrationStatuses = ["ported", "stays", "todo"] as const;

type MigrationStatus = (typeof migrationStatuses)[number];

export type MigrationRow = {
  source: string;
  tests?: readonly string[];
  status: MigrationStatus;
  e2e?: string;
  e2eTestsPerTarget?: number;
  note: string;
};

const notPlaywright =
  "Vitest runs it without driving Playwright itself, so it stays outside the migration";
const ownConfig = "Serves another app, so it needs an e2e config of its own";
const scriptsOff =
  "Opens a page with scripts off in some cases, which `web()` cannot; those cases stay";

const rows: readonly MigrationRow[] = [
  {
    source: "apps/playground/tests/behaviour-seam.test.ts",
    status: "todo",
    note: scriptsOff,
  },
  {
    source: "apps/playground/tests/box.test.ts",
    tests: [
      "one pixel below the md breakpoint with scripts on, ranks component default < style prop < consumer class < consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at md",
      "at the md breakpoint with scripts on, ranks component default < style prop < consumer class < consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at md",
    ],
    status: "ported",
    e2e: "apps/playground/tests/box.e2e.ts",
    e2eTestsPerTarget: 2,
    note: "The scripts-on cascade cases port. Defect check: the Box root props removed, both suites fail",
  },
  {
    source: "apps/playground/tests/box.test.ts",
    tests: [
      "with scripts off, ranks component default < style prop < consumer class < consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at md",
    ],
    status: "stays",
    note: "`web()` has no `javaScriptEnabled`",
  },
  {
    source: "apps/playground/tests/button.test.ts",
    tests: [
      "a <button> named exactly Default is on the page and has the library's background, text colour and height",
      "a consumer's plain class beats the library default it targets, and nothing else",
      "a theme's primaryColor re-themes the Button, its hover and its light variant, the selected tab, the open disclosure, the focused text input and the focus ring",
      "the nearest provider's primaryColor paints Outer theme in a dark island, in that element's own scheme, under an outer provider whose selector is an id",
      "the nearest provider's primaryColor paints Inner theme on a scope that is a dark island, in that element's own scheme, under an outer provider whose selector is an id",
      "the nearest provider's primaryColor paints Inner theme in a light island, in that element's own scheme, under an outer provider whose selector is an id",
      "a consumer's rule for the class that classes.root names beats the library's style it targets, and nothing else",
      "unstyled leaves a button that looks like a button the library does not style, and keeps the stable class",
    ],
    status: "ported",
    e2e: "apps/playground/tests/button.e2e.ts",
    e2eTestsPerTarget: 8,
    note: "The scripts-on Button cases port. Defect check: the Button background declarations removed, both suites fail",
  },
  {
    source: "apps/playground/tests/button.test.ts",
    tests: [
      "the <button> named exactly Default is on the page with scripts off and has the library's background, text colour and height",
      "a consumer's plain class beats the library default it targets with scripts off, and nothing else",
      "with scripts off, the theme's primaryColor re-themes the Button, its hover and its light variant, the selected tab, the open disclosure, the focused text input and the focus ring",
      "with scripts off, %s is painted by the nearest provider's primaryColor in that element's own scheme, under an outer provider whose selector is an id",
      "with scripts off, the consumer's rule for the class that classes.root names beats the library's style it targets, and nothing else",
      "with scripts off, unstyled leaves a button looking like a button the library does not style, and keeps the stable class",
    ],
    status: "stays",
    note: "`web()` has no `javaScriptEnabled`",
  },
  {
    source: "apps/playground/tests/color-scheme.test.ts",
    tests: [
      "the server writes the page's scheme on <html> and, in <head>, one script with the page's nonce that sets the scheme before the page paints",
    ],
    status: "stays",
    note: notPlaywright,
  },
  {
    source: "apps/playground/tests/color-scheme.test.ts",
    tests: [
      "with scripts off, auto follows the system: the tokens, color-scheme and lightHidden or darkHidden",
    ],
    status: "stays",
    note: "`web()` has no `javaScriptEnabled`",
  },
  {
    source: "apps/playground/tests/color-scheme.test.ts",
    tests: [
      "hydrated with nothing stored, the provider keeps auto and writes the system's scheme; each button sets, stores, toggles and clears it",
      "hydrated with a scheme stored, the provider reads it, and a change of the system's scheme moves auto",
      "with the client blocked, the pre-paint script alone sets the stored scheme",
      "the scheme on <html> is written by the pre-paint script and then once by the provider, both times the stored scheme, or with nothing stored the system's, and never the default between them",
      "a provider given forceColorScheme and getRootElement writes the forced scheme on its own element, its controls neither change, store nor clear a scheme, and it leaves <html> to the page's provider",
      "with a storage that throws when it is read, the page still renders the default and each button still switches and clears it",
      "with a storage whose every method throws, the page still renders the default and each button still switches and clears it",
      "a scheme set, cleared, or cleared with the whole storage on another page of the same origin reaches this one through the storage event, and a change of another key does not",
      "with the built stylesheet alone, lightHidden and darkHidden follow the nearest data-color-scheme, the light scheme where no ancestor has one, and an element that is shown keeps the display a style prop gives it",
      "with the built stylesheet alone, a consumer's override of a colour token on :root is reset inside a nested scheme, and reaches it once the consumer sets it on [data-color-scheme] too",
    ],
    status: "ported",
    e2e: "apps/playground/tests/color-scheme.e2e.ts",
    e2eTestsPerTarget: 20,
    note: "The browser-driven color scheme cases port",
  },
  {
    source: "apps/playground/tests/console-check.test.ts",
    status: "stays",
    note: "It tests the console check of the Vitest runner, which the `hydrated` fixture takes over in e2e, so it goes when the last playground test leaves Vitest",
  },
  {
    source: "apps/playground/tests/consumer.test.ts",
    tests: [
      "a class and an attribute that change after the first render reach each component's root, and a class that classes names reaches its part",
      "a consumer's ref receives the root element of every component",
      "a consumer rethemes a subtree by a provider whose theme's primaryColor names another palette, scoped by cssVariablesSelector",
    ],
    status: "ported",
    e2e: "apps/playground/tests/consumer.e2e.ts",
    e2eTestsPerTarget: 3,
    note: "The browser-driven consumer cases port. Defect check: the summary part props removed, both suites fail",
  },
  {
    source: "apps/playground/tests/consumer.test.ts",
    tests: [
      "depends on no StyleX build plugin",
      "gets server-rendered markup whose parts carry their stable classes, and a closed dialog",
      "gets its own stylesheet before the library layer in the bundle",
    ],
    status: "stays",
    note: "Manifest, server-renderer bytes and built-bundle checks run without driving a browser",
  },
  {
    source: "apps/playground/tests/dev-diagnostics.test.ts",
    tests: [
      "the page reports no console error or warning, nor a diagnostic of Solid's development build from our own code",
      "the development server prints its address, and the report Solid's development build makes of the diagnostic probe, so what it printed is read and its render runs that build",
      "the development server prints no error, warning or diagnostic of Solid's from our own code while it renders the page",
      "every upstream exception still describes a diagnostic that is reported, in a browser or by the development server",
    ],
    status: "ported",
    e2e: "apps/playground/tests/dev/dev-diagnostics.e2e.ts",
    e2eTestsPerTarget: 4,
    note: "The browser and development-server cases port. Each target gets a development server of its own because e2e assigns free ports per target",
  },
  {
    source: "apps/playground/tests/dev-diagnostics.test.ts",
    tests: ["no upstream exception is past its expiry date"],
    status: "stays",
    note: notPlaywright,
  },
  {
    source: "apps/playground/tests/disclosure.test.ts",
    tests: [
      "starts closed, opens on a click of its summary and closes on the next click",
      "opens on Enter and closes on Space while its summary has focus",
      "keeps a closed disclosure inside an open one looking closed",
      "styles on a part beats the library's style and the consumer's class on that part, closed and open",
    ],
    status: "ported",
    e2e: "apps/playground/tests/disclosure.e2e.ts",
    e2eTestsPerTarget: 4,
    note: "The scripts-on cases port. Defect check: the open summary background forced to the surface token, both suites fail",
  },
  {
    source: "apps/playground/tests/disclosure.test.ts",
    tests: [
      "a disclosure opens with scripts turned off",
      "scripts off: a part's styles beat the library and the consumer's class, closed and open",
    ],
    status: "stays",
    note: "`web()` has no `javaScriptEnabled`",
  },
  {
    source: "apps/playground/tests/layer-order.test.ts",
    status: "stays",
    note: "It server-renders the built components in the test process; e2e compiles their preserved JSX as React because Solid has no automatic jsx runtime",
  },
  {
    source: "apps/playground/tests/font-family.test.ts",
    tests: [
      "with scripts on, the page's text, a Button and a TextInput take the --solix-font-family token's default and not the browser's own font, and the provider's fontFamily reaches only what its selector names",
      "with the built stylesheet alone, an unlayered rule on <html> gives the page's text the font of the app or the library as the README says",
      "with the built stylesheet alone, a rule on <html> in a layer the app declares after the library's stylesheet gives the page's text the font of the app or the library as the README says",
      "with the built stylesheet alone, a rule on <html> in a layer the app declares before the library's stylesheet gives the page's text the font of the app or the library as the README says",
      "with the built stylesheet alone, the same layers, with ui-sdk and solix listed first in the app's order statement gives the page's text the font of the app or the library as the README says",
      "with the built stylesheet alone, a rule on <body> in a layer the app declares before the library's stylesheet gives the page's text the font of the app or the library as the README says",
    ],
    status: "ported",
    e2e: "apps/playground/tests/font-family.e2e.ts",
    e2eTestsPerTarget: 6,
    note: "The scripts-on font and stylesheet-only cascade cases port. Defect check: the page font declaration removed, both suites fail",
  },
  {
    source: "apps/playground/tests/font-family.test.ts",
    tests: [
      "with scripts off, the page's text, a Button and a TextInput take the --solix-font-family token's default and not the browser's own font, and the provider's fontFamily reaches only what its selector names",
    ],
    status: "stays",
    note: "`web()` has no `javaScriptEnabled`",
  },
  {
    source: "apps/playground/tests/layout.test.ts",
    tests: [
      "a Space keeps the height and width it is given as its minimum, unless mih or miw replaces it",
      "a Center puts its content in its middle, and an inline Center is an inline flex container that component makes a link",
      "a Stack lays its children out in a column with the md gap, or the gap and alignment it is given",
      "a Group lays its children out in a wrapping row with the md gap, and with grow gives each an equal share, or lets one take more when preventGrowOverflow is false",
      "a Flex sets each flexbox property it is given, switches the responsive ones at md, keeps rowGap over gap, and renders the element component names",
      "a Container centres its content up to its size, takes the whole width when fluid, and with the grid strategy puts its children in a middle column that a breakout child leaves",
      "a SimpleGrid takes the columns and spacing its breakpoints name, or with container queries the columns its container's width names, and fills a row with columns at least minColWidth wide",
      "a Grid gives each column the share of its row that span names, at each breakpoint or container width, after an offset and in the order given, with auto and content spans, columns and grow",
      "past the lg breakpoint, a Space's mih or miw from md still holds over its h or w",
      "a page widened from one pixel below md to md passes the Box's checks and every layout check at md",
    ],
    status: "ported",
    e2e: "apps/playground/tests/layout.e2e.ts",
    e2eTestsPerTarget: 18,
    note: "The scripts-on layout component and breakpoint cases port. Defect check: Grid gap declaration removed, both suites fail",
  },
  {
    source: "apps/playground/tests/layout.test.ts",
    tests: [
      "a Space with scripts off keeps the height and width it is given as its minimum, unless mih or miw replaces it",
      "a Center with scripts off puts its content in its middle, and an inline Center is an inline flex container that component makes a link",
      "a Stack with scripts off lays its children out in a column with the md gap, or the gap and alignment it is given",
      "a Group with scripts off lays its children out in a wrapping row with the md gap, and with grow gives each an equal share, or lets one take more when preventGrowOverflow is false",
      "a Flex with scripts off sets each flexbox property it is given, switches the responsive ones at md, keeps rowGap over gap, and renders the element component names",
      "a Container with scripts off centres its content up to its size, takes the whole width when fluid, and with the grid strategy puts its children in a middle column that a breakout child leaves",
      "a SimpleGrid with scripts off takes the columns and spacing its breakpoints name, or with container queries the columns its container's width names, and fills a row with columns at least minColWidth wide",
      "a Grid with scripts off gives each column the share of its row that span names, at each breakpoint or container width, after an offset and in the order given, with auto and content spans, columns and grow",
      "the Grid section is as tall while its last streamed column is still on its way, as the page shows it with scripts off, as once the column has arrived, so nothing below it moves",
    ],
    status: "stays",
    note: "`web()` has no `javaScriptEnabled`",
  },
  {
    source: "apps/playground/tests/modal-protocol.test.ts",
    status: "todo",
    note: "Generated sequences with fast-check, which have no e2e counterpart yet",
  },
  {
    source: "apps/playground/tests/modal.test.ts",
    tests: [
      "starts closed and opens as a modal over the page when the app asks",
      "tells the app it closed, whichever way the user closed it",
      "stays open when the user presses inside it",
    ],
    status: "ported",
    e2e: "apps/playground/tests/modal.e2e.ts",
    e2eTestsPerTarget: 3,
    note: "The scripts-on Modal cases port. Defect check: the dialog forced open with hydration close removed, both suites fail",
  },
  {
    source: "apps/playground/tests/modal.test.ts",
    tests: ["a modal stays closed with scripts turned off"],
    status: "stays",
    note: "`web()` has no `javaScriptEnabled`",
  },
  { source: "apps/playground/tests/primitives-hydration.test.ts", status: "todo", note: "" },
  {
    source: "apps/playground/tests/style-nonce.test.ts",
    tests: [
      "every <style> on it carries the page's nonce, the policy refuses none, and the theme stays under its selector, where it sets a Box's padding",
    ],
    status: "ported",
    e2e: "apps/playground/tests/style-nonce.e2e.ts",
    e2eTestsPerTarget: 2,
    note: "The hydrated and hydrated-without-meta-nonce cases port. Defect check: the library style nonce removed, both suites fail",
  },
  {
    source: "apps/playground/tests/style-nonce.test.ts",
    tests: [
      "every <style> on it carries the page's nonce with scripts off, the policy refuses none, and the theme stays under its selector, where it sets a Box's padding",
    ],
    status: "stays",
    note: "`web()` has no `javaScriptEnabled`",
  },
  {
    source: "apps/playground/tests/style-nonce.test.ts",
    tests: [
      "the server gives each page a nonce of its own, and every <style> in its markup carries it",
    ],
    status: "stays",
    note: notPlaywright,
  },
  {
    source: "apps/playground/tests/tabs-protocol.test.ts",
    status: "todo",
    note: "Generated sequences with fast-check, which have no e2e counterpart yet",
  },
  {
    source: "apps/playground/tests/targets.test.ts",
    status: "stays",
    note: "It checks the element numbering that styleOf reads through against Playwright's own locators, so it needs Playwright itself",
  },
  {
    source: "apps/playground/tests/tabs.model.test.ts",
    status: "todo",
    note: "Replays the state graph of the Tabs models step by step, which has no e2e counterpart yet",
  },
  { source: "apps/playground/tests/tabs.test.ts", status: "todo", note: scriptsOff },
  {
    source: "apps/playground/tests/ui-sdk-strict.test.ts",
    tests: [
      "strict mode keeps the hydrated Tabs behavior unchanged and turns the controlled-refusal warning into a page error",
    ],
    status: "ported",
    e2e: "apps/playground/tests/dev/ui-sdk-strict.e2e.ts",
    e2eTestsPerTarget: 1,
    note: "The browser-driven strict-mode case ports to the development target. Defect check: the page nonce removed, both suites fail",
  },
  {
    source: "apps/playground/tests/ui-sdk-strict.test.ts",
    tests: [
      "the development server's SSR markup carries Tabs and the style nonce before hydration",
    ],
    status: "stays",
    note: notPlaywright,
  },
  {
    source: "apps/playground/tests/text-input.test.ts",
    tests: [
      "has the library's border, height, background and text colour",
      "a consumer's plain class beats the library's background, and the height stays the library's",
      "shows the error border only after the user has committed an invalid value",
      "takes the primary border while it has keyboard focus",
      "looks disabled and cannot be typed in when disabled",
    ],
    status: "ported",
    e2e: "apps/playground/tests/text-input.e2e.ts",
    e2eTestsPerTarget: 7,
    note: "The commit test splits into three, one per outcome. Defect check: `:user-invalid` given the border token, both suites fail",
  },
  {
    source: "apps/playground/tests/text-input.test.ts",
    tests: ["a text input has the library's border with scripts turned off"],
    status: "stays",
    note: "`web()` has no `javaScriptEnabled`",
  },
  {
    source: "apps/storybook/tests/storybook-interface.test.ts",
    tests: [
      "the sidebar lists every component the story index holds",
      "a story picked in the sidebar renders in the preview, and its play function passes in the interactions panel",
      "the accessibility panel opens and reports no violation of the story picked in the sidebar",
      "a story's text arg changed through the controls panel reaches the preview",
      "a select the type checker gives a prop of the story's component, in the controls panel, reaches the preview",
      "a control changed in the configurator's canvas changes the Controls panel, and a control changed in the panel changes the configurator's preview, code and field, one state",
      "on a component's docs page, which shows its configurator and no other story, a control changed in the configurator changes its preview and its code",
      "axe finds no violation of WCAG 2 A or AA on a component's docs page in the light scheme",
      "axe finds no violation of WCAG 2 A or AA on a component's docs page in the dark scheme",
      "on every component's docs page at 1440 by 1000, the code's first line shows in the first screen beside the preview, and at 600 wide the page scrolls no sideways and clips no props panel",
      "the interface has requestIdleCallback and cancelIdleCallback",
      "the interface reports no console error",
    ],
    status: "ported",
    e2e: "apps/storybook/tests/storybook-interface.e2e.ts",
    e2eTestsPerTarget: 24,
    note: "The browser-driven interface cases port to the static Storybook target, in normal and no-idle-callback modes. Defect evidence is e2e-only because the cases leave the old runner",
  },
  {
    source: "apps/storybook/tests/storybook-interface.test.ts",
    tests: [
      "the scripts of the Storybook package are the ones this test runs under the telemetry collector",
      "the static build succeeds and sends no Storybook telemetry",
      "every component of the story index has a docs page, and only the shared props' stories have none",
    ],
    status: "stays",
    note: notPlaywright,
  },
  { source: "apps/stylex-consumer/tests/stylex-consumer.test.ts", status: "todo", note: ownConfig },
];

const outsideTheMigration = [
  "apps/configurator/tests/imports.test.ts",
  "apps/configurator/tests/print-element.test.ts",
  "apps/configurator/tests/scenes.test.ts",
  "apps/playground/tests/dev-server.test.ts",
  "apps/playground/tests/keyboard-table.test.ts",
  "apps/storybook/tests/accessibility-scan.test.ts",
  "apps/storybook/tests/broken-stories.test.ts",
  "apps/storybook/tests/every-value-judge.test.ts",
  "apps/storybook/tests/every-value-stories.test.ts",
  "apps/storybook/tests/stories-in-verify.test.ts",
  "apps/storybook/tests/story-controls-watch.test.ts",
  "apps/storybook/tests/story-controls.test.ts",
  "apps/storybook/tests/story-coverage.test.ts",
  "apps/storybook/tests/story-spec.test.ts",
];

export const migrationRows: readonly MigrationRow[] = [
  ...rows,
  ...outsideTheMigration.map((source): MigrationRow => ({
    source,
    status: "stays",
    note: notPlaywright,
  })),
].sort((one, other) => (one.source < other.source ? -1 : one.source > other.source ? 1 : 0));

type MigrationFacts = {
  sourceFiles: readonly string[];
  sourceText: (file: string) => string | undefined;
  e2eTestsOnEachTarget: (file: string) => Readonly<Record<string, number>> | undefined;
};

export function migrationProblems(
  rows: readonly MigrationRow[],
  { sourceFiles, sourceText, e2eTestsOnEachTarget }: MigrationFacts,
): string[] {
  const rowsOf = (file: string) => rows.filter(({ source }) => source === file);
  return [
    ...sourceFiles
      .filter((file) => rowsOf(file).length === 0)
      .map((file) => `${migrationFile}: ${file} has no row. Add one to scripts/migration.ts.`),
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
      const statusProblems = migrationStatuses.includes(row.status)
        ? []
        : [`${where} has a status that is not one of ${migrationStatuses.join(", ")}.`];
      const titleProblems = (row.tests ?? []).flatMap((title) => {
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
      if (row.status !== "ported") return [...statusProblems, ...titleProblems];
      const counts = row.e2e === undefined ? undefined : e2eTestsOnEachTarget(row.e2e);
      if (counts === undefined) {
        return [...statusProblems, ...titleProblems, `${where} names no e2e file that exists.`];
      }
      const countProblems = Object.entries(counts)
        .filter(([, count]) => count !== row.e2eTestsPerTarget)
        .map(
          ([target, count]) =>
            `${where} says ${row.e2eTestsPerTarget ?? 0} e2e tests on each target, but e2e list gives ${count} on ${target}.`,
        );
      return [...statusProblems, ...titleProblems, ...countProblems];
    }),
  ];
}

const header = [
  "# Migration to e2e",
  "",
  "This file is generated from `scripts/migration.ts` by `node scripts/write-migration.ts`; edit the ledger there. `tests/migration.test.ts` fails when the ledger and the repository drift.",
  "",
  "Source: Playwright driven directly from Vitest, in `apps/playground/tests`, `apps/stylex-consumer/tests` and `apps/storybook/tests/storybook-interface.test.ts`, with their helpers in `tests/support` (guide: https://e2e.com/docs/migrate/playwright.md, engine: https://e2e.com/docs/web.md)",
  "e2e: `e2e.config.ts`, tests `apps/playground/tests/**/*.e2e.ts` in its first level, and `e2e.dev.config.ts`, tests `apps/playground/tests/dev/**/*.e2e.ts`",
  "Start dependencies: none; `vp run test:e2e` builds the packages, and each target's `app.command` starts the built playground with `node dist/server/node.js` on a free port",
  "Run old: `vp test <file>`",
  "Run new: `vp run test:e2e`, or `vp run build:packages` and then `vp run e2e run <file>` and `vp run e2e:dev`",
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
  "| apps/playground/tests/support/playground.ts `openPage()` and `computed()` | the `expected` and `styleOf` fixtures of e2e-playground.ts, with apps/playground/tests/support/targets.ts | text-input, disclosure |",
  "| scripts/expected-values.ts `expectedValues()` | the same function, given each runner's reader | text-input, disclosure |",
  "| tests/support/server-process.ts | tests/support/server-supervisor.ts, which `app.command` of each development target runs so stdout, stderr and their order are separate files | dev-diagnostics |",
  "",
];

const gaps = [
  "## Gaps",
  "",
  "- `web()` takes no `javaScriptEnabled`, and the guide does not list it, so every test that opens a page with scripts off stays in the old runner.",
  "- `page.on('console')` and `page.on('pageerror')` are \"Planned\" in the guide. An init script records `console.error`, `console.warn`, uncaught errors, unhandled rejections, resources that fail to load and refusals of the page's content security policy. A message the browser itself logs for any other reason reaches only the old runner.",
  "- `locator.evaluate()` is \"Planned\". `styleOf` numbers the page's elements, asks the runner's own `getByRole` or `getByText` for the number of the one element it finds, and reads the computed style of that element.",
  "- e2e saves a screenshot of every failed test under `.e2e/results/<test>/attempt-<n>/screenshots`, and no option turns it off. `.e2e` is ignored by git, and no workflow uploads it.",
  "- When a test fails, e2e's capture of the failed screen adds a stylesheet that the playground's policy refuses, so the trace's App log shows `Refused to apply a stylesheet` at the failing step. It is e2e's, not the app's.",
  "- e2e sends anonymous telemetry unless `E2E_TELEMETRY_DISABLED=1` is set, which the root `e2e` script does: run it as `vp run e2e <command>`.",
  "- Generated sequences with fast-check (tabs-protocol, modal-protocol) have no e2e counterpart and have not been tried.",
  "",
  "## Next",
  "",
  "apps/playground/tests/behaviour-seam.test.ts.",
];

function cell(text: string): string {
  return text === "" ? "-" : text.replaceAll("|", "\\|");
}

export function migrationMarkdown(rows: readonly MigrationRow[] = migrationRows): string {
  const total = (status: MigrationStatus) => rows.filter((row) => row.status === status).length;
  const table = [
    "| Source | Tests | Status | e2e | e2e tests on each target | Notes |",
    "| --- | --- | --- | --- | --- | --- |",
    ...rows
      .map((row) =>
        [
          row.source,
          row.tests?.map((title) => `"${title}"`).join("; ") ?? "all",
          row.status,
          row.e2e ?? "",
          row.e2eTestsPerTarget === undefined ? "" : String(row.e2eTestsPerTarget),
          row.note,
        ]
          .map(cell)
          .join(" | "),
      )
      .map((line) => `| ${line} |`),
    "",
    `${rows.length} rows: ${migrationStatuses.map((status) => `${total(status)} ${status}`).join(", ")}.`,
    "",
  ];
  return [...header, ...table, ...helpers, ...gaps, ""].join("\n");
}
