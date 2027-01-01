import { expect, test } from "vite-plus/test";
import { runTlc } from "#/scripts/formal/tlc.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const light = [
  'import { TLA } from "tla";',
  'let light: "red" | "green" = "red";',
  'export const turn = () => { if (light === "red") light = "green"; };',
  "",
].join("\n");
const staysRed = 'export const staysRed = () => light === "red";\n';
const neverTurns = 'export const neverTurns = TLA.always(() => light === "red");\n';
const turnsBack =
  'export const turnsBack = TLA.leadsTo(() => light === "green", () => light === "red");\n';
const turnsOff = 'export const turnsOff = TLA.leadsTo(() => light === "green", () => false);\n';

test.each([
  ["an invariant", staysRed, "staysRed"],
  ["a property of a step", neverTurns, "neverTurns"],
  ["a property over time", turnsBack, "turnsBack"],
  ["two properties over time at once", `${turnsBack}${turnsOff}`, "turnsBack"],
])(
  "a model that breaks %s is refused by the name of the rule it breaks",
  async (_, rules, rule) => {
    await inTemporaryTree(
      { "package.json": '{"type":"module"}', "formal/Light.tla.ts": `${light}${rules}` },
      async (root) => {
        expect((await runTlc("formal/Light.tla.ts", { root })).rule).toBe(rule);
      },
    );
  },
);
