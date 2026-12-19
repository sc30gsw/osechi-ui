import { globSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { inSection } from "#/apps/playground/tests/support/in-section.ts";
import { descendants, parse, parseText, ts } from "#/scripts/syntax.ts";
import { playgroundLocatorRatchetBaselines } from "#/tests/rules/fixtures/playground-locator-ratchet.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const queryMethods = new Set([
  "locator",
  "getByRole",
  "getByText",
  "getByLabel",
  "getByPlaceholder",
  "getByAltText",
  "getByTitle",
  "getByTestId",
]);

const textQueryMethods = new Set([
  "getByText",
  "getByLabel",
  "getByPlaceholder",
  "getByAltText",
  "getByTitle",
]);

const pageRoots = new Set(["page", "browser", "screen"]);
const pageFactories = new Set(["playwrightPage", "livePage"]);
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

function hasExactTrue(node: ts.Expression | undefined): boolean {
  if (!node || !ts.isObjectLiteralExpression(node)) return false;
  return node.properties.some(
    (property) =>
      ts.isPropertyAssignment(property) &&
      ts.isIdentifier(property.name) &&
      property.name.text === "exact" &&
      property.initializer.kind === ts.SyntaxKind.TrueKeyword,
  );
}

function isPageReceiver(expression: ts.Expression): boolean {
  if (ts.isIdentifier(expression) && pageRoots.has(expression.text)) return true;
  return (
    ts.isCallExpression(expression) &&
    ts.isIdentifier(expression.expression) &&
    pageFactories.has(expression.expression.text)
  );
}

type LocatorCounts = {
  pageReads: number;
  nonExactNames: number;
};

function nameOptionOf(options: ts.ObjectLiteralExpression): ts.Node | undefined {
  const property = options.properties.find(
    (candidate) =>
      (ts.isPropertyAssignment(candidate) || ts.isShorthandPropertyAssignment(candidate)) &&
      ts.isIdentifier(candidate.name) &&
      candidate.name.text === "name",
  );
  if (property !== undefined && ts.isPropertyAssignment(property)) return property.initializer;
  if (property !== undefined && ts.isShorthandPropertyAssignment(property)) return property.name;
  return undefined;
}

const isStringName = (node: ts.Node | undefined): boolean =>
  node !== undefined && (ts.isStringLiteralLikeNode(node) || ts.isTemplateExpression(node));

const isOptionsWithoutExact = (node: ts.Expression | undefined): boolean =>
  node === undefined || (ts.isObjectLiteralExpression(node) && !hasExactTrue(node));

function isLooseRoleName(node: ts.CallExpression): boolean {
  const options = node.arguments[1];
  if (options === undefined || !ts.isObjectLiteralExpression(options)) return false;
  return isStringName(nameOptionOf(options)) && !hasExactTrue(options);
}

function isLooseTextName(node: ts.CallExpression): boolean {
  return isStringName(node.arguments[0]) && isOptionsWithoutExact(node.arguments[1]);
}

function isLooseName(node: ts.CallExpression, method: string): boolean {
  if (method === "getByRole") return isLooseRoleName(node);
  return textQueryMethods.has(method) && isLooseTextName(node);
}

function countInSource(source: ts.SourceFile): LocatorCounts {
  const counts: LocatorCounts = { pageReads: 0, nonExactNames: 0 };
  for (const node of descendants(source)) {
    if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) continue;
    const method = node.expression.name.text;
    if (queryMethods.has(method) && isPageReceiver(node.expression.expression)) {
      counts.pageReads += 1;
    }
    if (isLooseName(node, method)) counts.nonExactNames += 1;
  }
  return counts;
}

const millisecondsInDay = 86_400_000;
const baselineLimit =
  "Scope queries with inSection(page, id) from apps/playground/tests/support/in-section.ts.";
const nameLimit =
  "Pass { exact: true } (or a RegExp) so substring matches cannot hit sibling controls.";

function baselineProblems(
  file: string,
  baseline: { reason: string; expires: string },
  files: readonly string[],
): string[] {
  const expiresAt = Date.parse(baseline.expires);
  const dated =
    isoDate.test(baseline.expires) &&
    !Number.isNaN(expiresAt) &&
    new Date(expiresAt).toISOString().slice(0, 10) === baseline.expires;
  return [
    files.includes(file)
      ? ""
      : `${file}: listed in baseline but no longer exists; remove the entry.`,
    baseline.reason.trim() === ""
      ? `${file}: baseline exception must carry a non-empty reason.`
      : "",
    dated
      ? ""
      : `${file}: baseline expiry ${JSON.stringify(baseline.expires)} is not a date as YYYY-MM-DD.`,
    dated && expiresAt + millisecondsInDay <= Date.now()
      ? `${file}: baseline expired on ${baseline.expires}; fix the reads.`
      : "",
  ].filter((problem) => problem !== "");
}

function countProblems(
  file: string,
  counts: { pageReads: number; nonExactNames: number },
  baseline: { pageReads: number; nonExactNames: number } | undefined,
): string[] {
  const kinds = [
    ["page-wide reads", counts.pageReads, baseline?.pageReads ?? 0, baselineLimit],
    [
      "string name matches without exact: true",
      counts.nonExactNames,
      baseline?.nonExactNames ?? 0,
      nameLimit,
    ],
  ] as const;
  return kinds.flatMap(([what, now, allowed, fix]) => {
    if (now > allowed) return [`${file}: ${what} rose from ${allowed} to ${now}. ${fix}`];
    if (now < allowed)
      return [`${file}: ${what} fell from ${allowed} to ${now}. Lower the baseline.`];
    return [];
  });
}

test(
  "playground e2e tests do not add page-wide reads or string name matches without exact: true above their baseline",
  { tags: ["rule:playground-locator-ratchet"] },
  () => {
    const files = globSync("apps/playground/tests/*.e2e.ts", { cwd: repositoryRoot }).sort();
    expect(files.length).toBeGreaterThan(20);

    const violations = [
      ...Object.entries(playgroundLocatorRatchetBaselines).flatMap(([file, baseline]) =>
        baselineProblems(file, baseline, files),
      ),
      ...files.flatMap((file) =>
        countProblems(
          file,
          countInSource(parse(join(repositoryRoot, file))),
          playgroundLocatorRatchetBaselines[file],
        ),
      ),
    ];

    expect(violations).toEqual([]);
  },
);

test("counts a page-wide locator and a non-exact string name match, and accepts inSection with exact: true", () => {
  const broken = parseText(
    `
    async function check(page: any, browser: any, section: any) {
      await browser.locator("input").first().click();
      await section.getByRole("textbox", { name: "Email" }).fill("a@b.c");
      await section.getByText("Email").click();
    }
    `,
    "broken.e2e.ts",
  );
  expect(countInSource(broken)).toEqual({ pageReads: 1, nonExactNames: 2 });

  const clean = parseText(
    `
    async function check(page: any, browser: any) {
      const section = inSection(page, "text-input");
      await inSection(browser, "font-family").locator("input").first().click();
      await section.getByRole("textbox", { name: "Email", exact: true }).fill("a@b.c");
      await section.getByRole("textbox", { name: /^Email$/ }).fill("a@b.c");
      await section.getByText("Email", { exact: true }).click();
      const saved = /^Save$/;
      const exactly = { name: "Save", exact: true };
      await section.getByRole("button", { name: saved }).click();
      await section.getByText(saved).click();
      await section.getByRole("button", exactly).click();
    }
    `,
    "clean.e2e.ts",
  );
  expect(countInSource(clean)).toEqual({ pageReads: 0, nonExactNames: 0 });
});

test("inSection scopes a page to the element with that id and rejects an empty id", () => {
  const seen: string[] = [];
  const fakePage = {
    locator(selector: string) {
      seen.push(selector);
      return selector;
    },
  };
  expect(inSection(fakePage, "font-family")).toBe('[id="font-family"]');
  expect(inSection(fakePage, 'a"b\\c')).toBe('[id="a\\"b\\\\c"]');
  expect(seen).toEqual(['[id="font-family"]', '[id="a\\"b\\\\c"]']);
  expect(() => inSection(fakePage, "")).toThrow(/non-empty/);
  expect(() => inSection(fakePage, "   ")).toThrow(/non-empty/);
});
