import { globSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { requiredContext } from "#/packages/core/src/parent-context.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { typedSource } from "#/tests/support/library-sources.ts";

test("only one file of core writes the error of a part rendered outside its parent", () => {
  const written = globSync("packages/core/src/**/*.{ts,tsx}", { cwd: repositoryRoot }).filter(
    (file) => typedSource(join(repositoryRoot, file)).text.includes("must be rendered inside"),
  );

  expect(
    written,
    `write \`export const useCard = ${requiredContext.name}(CardContext, "Card")\` in a context file, not the check and its error`,
  ).toEqual(["packages/core/src/parent-context.ts"]);
});
