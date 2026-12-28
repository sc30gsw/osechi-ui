import { expect, test } from "vite-plus/test";
import { runTlc } from "#/scripts/formal/tlc.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const light = [
  "---- MODULE Light ----",
  "VARIABLE light",
  'Init == light = "red"',
  'turn == light = "red" /\\ light\' = "green"',
  "Next == turn",
  "Spec == Init /\\ [][Next]_light",
  'staysRed == light = "red"',
  'neverTurns == [][light\' = "red"]_light',
  'turnsGreen == light = "red" ~> light = "green"',
  'leavesRed == <>(light # "red")',
  "====",
  "",
].join("\n");

test.each([
  ["an invariant", "CHECK_DEADLOCK FALSE\nINVARIANTS\n  staysRed\n", "staysRed"],
  ["a property of a step", "CHECK_DEADLOCK FALSE\nPROPERTIES\n  neverTurns\n", "neverTurns"],
  ["a property over time", "CHECK_DEADLOCK FALSE\nPROPERTIES\n  turnsGreen\n", "turnsGreen"],
  [
    "two properties over time at once",
    "CHECK_DEADLOCK FALSE\nPROPERTIES\n  turnsGreen\n  leavesRed\n",
    "turnsGreen",
  ],
  ["a state with no step out", "", "deadlock"],
])(
  "a model that breaks %s is refused by the name of the rule it breaks",
  async (_, rules, rule) => {
    await inTemporaryTree(
      { "formal/Light.tla": light, "formal/Light.cfg": `SPECIFICATION Spec\n${rules}` },
      async (root) => {
        expect((await runTlc("formal/Light.tla", { root })).rule).toBe(rule);
      },
    );
  },
);
