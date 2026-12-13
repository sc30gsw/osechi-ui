import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { runTlc } from "#/scripts/formal/tlc.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const counter = [
  "---- MODULE Counter ----",
  "EXTENDS Integers",
  "VARIABLE count",
  "Init == count = 0",
  "Next == count' = (count + 1) % 3",
  "Spec == Init /\\ [][Next]_count",
  "====",
  "",
].join("\n");

test(
  "TLC writes the standard modules a model extends into its own scratch folder, not into the temp folder that every run shares, so two runs at once cannot overwrite each other's copy",
  { tags: ["rule:tla-model-specification"] },
  async () => {
    await inTemporaryTree(
      { "formal/Counter.tla": counter, "formal/Counter.cfg": "SPECIFICATION Spec\n" },
      async (root) => {
        const { output } = await runTlc("formal/Counter.tla", { root });

        expect(output).toContain("Parsing file <scratch>/Integers.tla");
        expect(output).not.toContain(join(tmpdir(), "Integers.tla"));
      },
    );
  },
);
