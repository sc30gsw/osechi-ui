import { readFileSync } from "node:fs";
import { basename, join, matchesGlob } from "node:path";
import { expect, test } from "vite-plus/test";
import { componentPackages } from "#/scripts/libraries.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const componentFiles = componentPackages.map(({ folder }) => `${folder}/src/[A-Z]*.tsx`);
const sectionFiles = "apps/playground/src/sections/*.tsx";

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
    expect(refProblems(components, sections)).toEqual([]);
  },
);

test("a component that no section passes a ref to, or that two do, is refused by name", () => {
  const sections = ['<Twice ref={refOf("Twice")} />', '<Twice ref={refOf("Twice")} /><Missing />'];
  expect(refProblems(["Twice", "Missing"], sections)).toEqual([
    expect.stringMatching(/^Twice: .* not 2,/),
    expect.stringMatching(/^Missing: .* not 0,/),
  ]);
});
