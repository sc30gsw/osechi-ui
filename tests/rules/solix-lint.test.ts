import { expect, test } from "vite-plus/test";
import { findingsOf, fixtureText } from "#/tests/support/solix-lint.ts";

async function linesFoundIn(rule: string, fixture: string): Promise<number[]> {
  const findings = await findingsOf(rule, fixtureText(`${rule}.${fixture}.txt`));
  return findings.map(({ line }) => line);
}

test(
  "a reactive primitive at module scope, or in a root made there, is found, and one in a function is not",
  { tags: ["rule:no-module-scope-state"] },
  async () => {
    expect(await linesFoundIn("no-module-scope-reactive", "broken")).toEqual([3, 4, 5, 7]);
    expect(await linesFoundIn("no-module-scope-reactive", "clean")).toEqual([]);
  },
);

test(
  "a module-level let that a function reassigns is found, and a local, a shadowed name and a module-scope write are not",
  { tags: ["rule:no-module-scope-state"] },
  async () => {
    expect(await linesFoundIn("no-module-scope-let", "broken")).toEqual([5, 10]);
    expect(await linesFoundIn("no-module-scope-let", "clean")).toEqual([]);
  },
);
