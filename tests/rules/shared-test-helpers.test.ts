import { join, matchesGlob } from "node:path";
import { expect, test } from "vite-plus/test";
import { testFiles } from "#/scripts/fixes-carry-tests.ts";
import { parseAll, parseText, ts } from "#/scripts/syntax.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const scriptFile = /\.[cm]?[jt]sx?$/;
const homes = {
  playgroundUrl: "apps/playground/tests/support/e2e-page.ts",
  answers: "tests/support/server-process.ts",
} as const;

const playgroundUrlCopy = `function playgroundUrl(app: App): string {
  if (app.baseUrl === undefined) throw new Error("the playground target has no base URL");
  return \`\${app.baseUrl}/\`;
}
`;
const answersCopy = `async function answers(url: string): Promise<boolean> {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}
`;

function helperRedeclarations(source: ts.SourceFile, file: string): string[] {
  return source.statements.flatMap((statement) => {
    if (!ts.isFunctionDeclaration(statement) || statement.name === undefined) return [];
    const name = statement.name.text;
    if (name !== "playgroundUrl" && name !== "answers") return [];
    const home = homes[name];
    return file === home ? [] : [`${file}: declare ${name} only in ${home}`];
  });
}

const testsAndTheirSupport = trackedFiles().filter(
  (file) =>
    scriptFile.test(file) && (matchesGlob(file, testFiles) || matchesGlob(file, "**/tests/**")),
);

test(
  "playgroundUrl and answers are declared only in the module that exports them",
  { tags: ["rule:shared-test-helper-one-module"] },
  () => {
    expect(testsAndTheirSupport).toContain(homes.playgroundUrl);
    expect(testsAndTheirSupport).toContain(homes.answers);
    const sources = parseAll(testsAndTheirSupport.map((file) => join(repositoryRoot, file)));
    expect(
      sources.flatMap((source, index) =>
        helperRedeclarations(source, testsAndTheirSupport[index] ?? ""),
      ),
    ).toEqual([]);
    for (const [name, file] of Object.entries(homes)) {
      const [source] = parseAll([join(repositoryRoot, file)]);
      expect(
        source?.statements.some(
          (statement) => ts.isFunctionDeclaration(statement) && statement.name?.text === name,
        ),
        file,
      ).toBe(true);
    }
  },
);

test.for([
  ["apps/playground/tests/modal-protocol.e2e.ts", "playgroundUrl", playgroundUrlCopy],
  ["apps/playground/tests/primitives-hydration.e2e.ts", "playgroundUrl", playgroundUrlCopy],
  ["apps/playground/tests/tabs-protocol.e2e.ts", "playgroundUrl", playgroundUrlCopy],
  ["apps/playground/tests/support/graph-replay.ts", "playgroundUrl", playgroundUrlCopy],
  ["tests/app-server.test.ts", "answers", answersCopy],
  ["tests/server-process.test.ts", "answers", answersCopy],
  ["tests/playground-ready-when-rendered.test.ts", "answers", answersCopy],
  ["tests/concurrent-runs.test.ts", "answers", answersCopy],
] as const)("the rule refuses the copy that %s held", ([file, name, code]) => {
  expect(helperRedeclarations(parseText(code, ".ts"), file)).toEqual([
    `${file}: declare ${name} only in ${homes[name]}`,
  ]);
});

test.for([
  [
    "the helper in its own module",
    homes.answers,
    answersCopy.replace("async function", "export async function"),
  ],
  [
    "a nested answers",
    "tests/evidence-video-notice.test.ts",
    `test("retry", () => { async function answers(url: string): Promise<boolean> { return false; } });\n`,
  ],
  [
    "a top-level const answers",
    "tests/app-server.test.ts",
    `const answers = async (url: string): Promise<boolean> => false;\n`,
  ],
] as const)("the rule passes %s", ([, file, code]) => {
  expect(helperRedeclarations(parseText(code, ".ts"), file)).toEqual([]);
});
