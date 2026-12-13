import { expect, test } from "vite-plus/test";
import { runTlc } from "#/scripts/formal/tlc.ts";

const modelThatExtendsStandardModules = "formal/input-states/InputStates.tla";

test(
  "TLC reads the standard modules it unpacks from the scratch directory of its own run, so two runs at once cannot delete each other's copy",
  { tags: ["rule:tlc-run-own-tmpdir"] },
  async () => {
    const { output } = await runTlc(modelThatExtendsStandardModules);
    const parsed = output
      .split("\n")
      .flatMap((line) => /^Parsing file (.*\.tla)$/.exec(line)?.[1] ?? []);

    expect(parsed.length).toBeGreaterThan(1);
    expect(parsed.filter((file) => !file.startsWith("<scratch>/"))).toEqual([]);
  },
);
