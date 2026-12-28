import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { requiredContext } from "#/packages/core/src/parent-context.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { authoringEntry } from "#/tests/support/library-sources.ts";

test(
  "only parent-context writes the error of a part rendered outside its parent",
  { tags: ["rule:parent-context-one-error"] },
  () => {
    const written = globSync("packages/*/src/**/*.{ts,tsx}", { cwd: repositoryRoot }).filter(
      (file) =>
        readFileSync(join(repositoryRoot, file), "utf8").includes("must be rendered inside"),
    );

    expect(
      written,
      `write \`export function useCard(part: string) { return ${requiredContext.name}(CardContext, "Card")(part); }\` in a context file, or import ${requiredContext.name} from ${authoringEntry} outside the core, not the check and its error`,
    ).toEqual(["packages/core/src/parent-context.ts"]);
  },
);
