import { readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";

test("Accordion steps keys through stepOverDisabled", () => {
  const source = readFileSync(new URL("../src/Accordion.tsx", import.meta.url), "utf8");
  expect(source).toContain('from "#/src/step-over-disabled.ts"');
  expect(source).not.toContain("stepPastDisabled");
});
