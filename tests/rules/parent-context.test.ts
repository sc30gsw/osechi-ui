import { basename } from "node:path";
import { expect, test } from "vite-plus/test";
import { contextOf } from "#/packages/core/src/parent-context.ts";
import { libraries, librarySourceFiles, typedSource } from "#/tests/support/library-sources.ts";

const helper = "parent-context.ts";
const waiting = ["tabs-context.ts"];

test("only one file of core writes the error of a part rendered outside its parent", () => {
  const core = libraries.find(({ name }) => name === "@osechi/core")?.source ?? "";
  const written = librarySourceFiles
    .filter((file) => file.startsWith(core))
    .filter((file) => typedSource(file).text.includes("must be rendered inside"))
    .map((file) => basename(file));

  expect(
    written.toSorted(),
    `write \`export const useCard = ${contextOf.name}(CardContext, "Card")\` in a context file, not the check and its error. A file of the waiting list that no longer writes them leaves that list`,
  ).toEqual([helper, ...waiting].toSorted());
});
