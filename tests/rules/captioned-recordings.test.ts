import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const e2eFiles = globSync("apps/playground/tests/*.e2e.ts", { cwd: repositoryRoot }).sort();
const legacyCap = 26;
const captionsModule = "#/tests/support/captions.ts";
const legacy = new Set([
  "accordion.e2e.ts",
  "accordion.model.e2e.ts",
  "behaviour-seam.e2e.ts",
  "box.e2e.ts",
  "button-states.e2e.ts",
  "button.e2e.ts",
  "buttons-and-loader.e2e.ts",
  "color-scheme.e2e.ts",
  "colour-variants.e2e.ts",
  "console-recorder.e2e.ts",
  "consumer.e2e.ts",
  "font-family.e2e.ts",
  "input.e2e.ts",
  "layout.e2e.ts",
  "modal-protocol.e2e.ts",
  "primitives-hydration.e2e.ts",
  "size-radius-motion.e2e.ts",
  "style-nonce.e2e.ts",
  "tabs-looks.e2e.ts",
  "tabs-protocol.e2e.ts",
  "tabs.e2e.ts",
  "tabs.model.e2e.ts",
  "targets.e2e.ts",
  "text-input.e2e.ts",
  "theme-defaults.e2e.ts",
]);

function textOf(file: string): string {
  return readFileSync(join(repositoryRoot, file), "utf8");
}

function captionTexts(text: string): string[] {
  return [...text.matchAll(/\bcaption\(([^;]*?)\);/gs)].map(([, call = ""]) => call);
}

const stateWords = [
  { before: /前：/, after: /後：/ },
  { before: /\bbefore\b/i, after: /\bafter\b/i },
];

function distinctCalls(captions: readonly string[]): boolean {
  return captions.some((first, at) =>
    captions.some(
      (second, other) =>
        at !== other &&
        stateWords.some(({ before, after }) => before.test(first) && after.test(second)),
    ),
  );
}

export function problemsWith(text: string): string[] {
  const tests = text.match(/\btest\(/g)?.length ?? 0;
  const focused = text.match(/\bfocusOn\(/g)?.length ?? 0;
  const captions = captionTexts(text);
  return [
    ...(text.includes(captionsModule) ? [] : [`import focusOn and caption from ${captionsModule}`]),
    ...(focused >= tests && tests > 0
      ? []
      : [
          `call focusOn in each test (${focused} calls for ${tests} tests), so the recording shows only the component under test`,
        ]),
    ...(distinctCalls(captions)
      ? []
      : [
          "caption a feature's state before it is switched and, in another caption call, its state after, with 前： in the first and 後： in the second",
        ]),
  ];
}

test(
  "every playground e2e file outside the legacy list isolates its component and captions each feature before and after it is switched",
  { tags: ["rule:recorded-drive-names-component"] },
  () => {
    const checked = e2eFiles.filter((file) => !legacy.has(file.split("/").at(-1) ?? ""));
    expect(checked.length).toBeGreaterThan(0);
    expect(
      checked.flatMap((file) => problemsWith(textOf(file)).map((problem) => `${file}: ${problem}`)),
    ).toEqual([]);
  },
);

test("the legacy list names only e2e files that exist and do not yet caption, and it is not longer than its cap", () => {
  expect(legacy.size).toBeLessThanOrEqual(legacyCap);
  const present = new Set(e2eFiles.map((file) => file.split("/").at(-1)));
  const stale = [...legacy].filter((name) => !present.has(name));
  const captioned = [...legacy].filter((name) =>
    textOf(`apps/playground/tests/${name}`).includes(captionsModule),
  );

  expect(stale).toEqual([]);
  expect(captioned).toEqual([]);
});

test.for([
  ["a test that names no caption", `test("x", async () => { await toggle("A"); });`],
  [
    "one caption that says before and after",
    `import { caption, focusOn } from "${captionsModule}";\ntest("x", async () => { await focusOn(b, "s", "C"); await caption(b, "C", "before and after"); });`,
  ],
  [
    "captions that say only before",
    `import { caption, focusOn } from "${captionsModule}";\ntest("x", async () => { await focusOn(b, "s", "C"); await caption(b, "C", "before"); });`,
  ],
  [
    "Japanese captions that say only before",
    `import { caption, focusOn } from "${captionsModule}";\ntest("x", async () => { await focusOn(b, "s", "C"); await caption(b, "C", "押す前：閉じている。"); await caption(b, "C", "名前が出た。"); });`,
  ],
  [
    "no isolation of the section",
    `import { caption } from "${captionsModule}";\ntest("x", async () => { await caption(b, "C", "before"); await caption(b, "C", "after"); });`,
  ],
])("the check refuses %s", ([, text]) => {
  expect(problemsWith(text)).not.toEqual([]);
});

test.each([
  ["X: before (off).", "X: after (on)."],
  ["押す前：一覧は閉じている。", "押した後：一覧が開いた。"],
])(
  "the check passes a test that isolates the component and captions %s and %s",
  (before, after) => {
    expect(
      problemsWith(
        `import { caption, focusOn } from "${captionsModule}";\ntest("x", async () => { await focusOn(b, "s", "C"); await caption(b, "C", "${before}"); await caption(b, "C", "${after}"); });`,
      ),
    ).toEqual([]);
  },
);
