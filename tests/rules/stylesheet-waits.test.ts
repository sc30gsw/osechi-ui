import { join, matchesGlob } from "node:path";
import { expect, test } from "vite-plus/test";
import { testFiles } from "#/scripts/fixes-carry-tests.ts";
import { descendants, parseAll, parseText, ts } from "#/scripts/syntax.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const scriptFile = /\.[cm]?[jt]sx?$/;

function listenedEvents(source: ts.SourceFile): Set<string> {
  return new Set(
    descendants(source).flatMap((node) => {
      if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return [];
      const [event] = node.arguments;
      return node.expression.name.text === "addEventListener" &&
        event !== undefined &&
        ts.isStringLiteralLikeNode(event)
        ? [event.text]
        : [];
    }),
  );
}

function waitsForLoadAlone(source: ts.SourceFile): boolean {
  const events = listenedEvents(source);
  const linksStylesheet = descendants(source).some(
    (node) => ts.isStringLiteralLikeNode(node) && node.text === "stylesheet",
  );
  return linksStylesheet && events.has("load") && !events.has("error");
}

const testsAndTheirSupport = trackedFiles().filter(
  (file) =>
    scriptFile.test(file) && (matchesGlob(file, testFiles) || matchesGlob(file, "**/tests/**")),
);

test(
  "no test or test support file waits for a stylesheet's load event without its error event, so a stylesheet that is missing fails the test at once",
  { tags: ["rule:stylesheet-wait-sees-error"] },
  () => {
    expect(testsAndTheirSupport).toContain("packages/core/tests/input-sections.browser.test.tsx");
    const sources = parseAll(testsAndTheirSupport.map((file) => join(repositoryRoot, file)));

    expect(
      sources.flatMap((source, index) =>
        waitsForLoadAlone(source) ? [testsAndTheirSupport[index] ?? ""] : [],
      ),
    ).toEqual([]);
  },
);

test.for([
  [
    "a load listener alone",
    'link.rel = "stylesheet";\nawait new Promise((done) => link.addEventListener("load", done));',
  ],
  [
    "a load listener with an options argument",
    'link.rel = "stylesheet";\nlink.addEventListener("load", done, { once: true });',
  ],
])("the rule refuses a stylesheet awaited through %s", ([, code]) => {
  expect(waitsForLoadAlone(parseText(`${code}\n`, ".ts"))).toBe(true);
});

test.for([
  [
    "a load and an error listener",
    'link.rel = "stylesheet";\nlink.addEventListener("load", done);\nlink.addEventListener("error", fail);',
  ],
  ["a frame that is not a stylesheet", 'frame.addEventListener("load", done);'],
  ["a stylesheet that is never awaited", 'link.rel = "stylesheet";\ndocument.head.append(link);'],
])("the rule passes %s", ([, code]) => {
  expect(waitsForLoadAlone(parseText(`${code}\n`, ".ts"))).toBe(false);
});
