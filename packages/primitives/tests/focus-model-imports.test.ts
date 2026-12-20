import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";

const repositoryRoot = join(import.meta.dirname, "../../..");

function sourceOf(path: string): string {
  return readFileSync(join(repositoryRoot, path), "utf8");
}

test("focus browser tests import the model list from a module that loads without Node builtins", () => {
  for (const file of [
    "packages/primitives/tests/create-focus-return.browser.test.ts",
    "packages/primitives/tests/create-focus-trap.browser.test.tsx",
  ]) {
    const text = sourceOf(file);
    expect(text).toContain('from "../../../scripts/formal-models.ts"');
    expect(text).not.toContain("scripts/formal-verification.ts");
  }

  const models = sourceOf("scripts/formal-models.ts");
  expect(models).not.toMatch(/from ["']node:/);
});
