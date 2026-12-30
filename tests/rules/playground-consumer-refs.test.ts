import { readFileSync } from "node:fs";
import { basename, join, matchesGlob } from "node:path";
import { expect, test } from "vite-plus/test";
import { componentPackages } from "#/scripts/libraries.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const componentFiles = componentPackages.map(({ folder }) => `${folder}/src/[A-Z]*.tsx`);
const sectionFiles = "apps/playground/src/sections/*.tsx";

function isInList(text: string, at: number): boolean {
  const before = text.slice(0, at);
  return before.split(/<For\b/).length > before.split("</For>").length;
}

function repeatedRefs(sections: readonly string[]): string[] {
  return sections.flatMap((text) =>
    [...text.matchAll(/ref=\{refOf\("(\w+)"\)\}/gi)]
      .filter(({ index }) => isInList(text, index))
      .map(
        ([, name]) =>
          `${name}: a <For> gives its ref={refOf("${name}")} to every item. Pass it to one <${name}> outside the list, or call refOf("${name}")(element) only where index() is 0.`,
      ),
  );
}

function refProblems(components: readonly string[], sections: readonly string[]): string[] {
  const given = sections.flatMap((text) =>
    [...text.matchAll(/\brefOf\("(\w+)"\)/g)].map(([, name]) => name),
  );
  return components
    .map((name) => ({ name, times: given.filter((other) => other === name).length }))
    .filter(({ times }) => times !== 1)
    .map(
      ({ name, times }) =>
        `${name}: pass ref={refOf("${name}")} to exactly one <${name}> of the playground sections, not ${times}, so that apps/playground/tests/consumer.e2e.ts sees the element its ref receives.`,
    );
}

test(
  "exactly one playground section passes a consumer's ref to each exported component",
  { tags: ["rule:exported-component-passes-consumer"] },
  () => {
    const files = trackedFiles();
    const components = files
      .filter((file) => componentFiles.some((glob) => matchesGlob(file, glob)))
      .map((file) => basename(file, ".tsx"));
    expect(components).toContain("WeekdaysRow");
    const sections = files
      .filter((file) => matchesGlob(file, sectionFiles))
      .map((file) => readFileSync(join(repositoryRoot, file), "utf8"));
    expect([...refProblems(components, sections), ...repeatedRefs(sections)]).toEqual([]);
  },
);

test("a component that no section passes a ref to, or that two do, is refused by name", () => {
  const sections = ['<Twice ref={refOf("Twice")} />', '<Twice ref={refOf("Twice")} /><Missing />'];
  expect(refProblems(["Twice", "Missing"], sections)).toEqual([
    expect.stringMatching(/^Twice: .* not 2,/),
    expect.stringMatching(/^Missing: .* not 0,/),
  ]);
});

test("a ref that a list gives to each of its items is refused, and one beside a list or for the first item alone is not", () => {
  const inList = (item: string) => `<For each={rows}>{(row, index) => ${item}}</For>`;
  expect(repeatedRefs([inList('<Each ref={refOf("Each")} />')])).toEqual([
    expect.stringMatching(/^Each: a <For> gives/),
  ]);
  expect(
    repeatedRefs([
      `${inList("<Each />")}<Beside ref={refOf("Beside")} />`,
      inList('<First ref={(element) => { if (index() === 0) refOf("First")(element); }} />'),
    ]),
  ).toEqual([]);
});
