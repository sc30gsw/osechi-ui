import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, vi } from "vite-plus/test";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const model = "formal/Counter.tla";
const config = "SPECIFICATION Spec\nINVARIANTS\n  staysLow\n";

function counterTo(size: number, limit: number): string {
  return [
    "---- MODULE Counter ----",
    `\\* ${randomUUID()}`,
    "EXTENDS Integers",
    "VARIABLE count",
    "Init == count = 0",
    `Next == count' = (count + 1) % ${size}`,
    "Spec == Init /\\ [][Next]_count",
    `staysLow == count < ${limit}`,
    "====",
    "",
  ].join("\n");
}

async function withoutJava<T>(run: () => Promise<T>): Promise<T> {
  vi.stubEnv("JAVA", "/no/java/here");
  try {
    return await run();
  } finally {
    vi.unstubAllEnvs();
  }
}

test(
  "TLC gives the state graph of a model once and the graph is read again while no file beside the model changes, and an edit of the model or of its config makes TLC run again",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    await inTemporaryTree(
      { [model]: counterTo(3, 3), "formal/Counter.cfg": config },
      async (root) => {
        const graph = () => checkedGraph(model, { root });
        await expect(withoutJava(graph)).rejects.toThrow("TLC needs Java");

        const first = await graph();
        expect(first.states.size).toBe(3);
        expect(await withoutJava(graph)).toEqual(first);

        writeFileSync(join(root, "formal/Counter.cfg"), `${config}\n`);
        await expect(withoutJava(graph)).rejects.toThrow("TLC needs Java");

        writeFileSync(join(root, model), counterTo(5, 5));
        await expect(withoutJava(graph)).rejects.toThrow("TLC needs Java");
        expect((await graph()).states.size).toBe(5);
      },
    );
  },
);

test(
  "a model edited after its graph was asked for and before TLC reads it leaves no graph of the edit behind for the model as it was",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    const before = counterTo(3, 3);
    await inTemporaryTree({ [model]: before, "formal/Counter.cfg": config }, async (root) => {
      const asked = checkedGraph(model, { root });
      writeFileSync(join(root, model), counterTo(5, 5));
      expect((await asked).states.size).toBe(5);

      writeFileSync(join(root, model), before);
      expect((await checkedGraph(model, { root })).states.size).toBe(3);
    });
  },
);

test(
  "the graph of a model that breaks a rule is refused each time it is asked for",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    await inTemporaryTree(
      { [model]: counterTo(3, 2), "formal/Counter.cfg": config },
      async (root) => {
        for (const _ of [1, 2]) {
          await expect(checkedGraph(model, { root })).rejects.toThrow("staysLow broke");
        }
      },
    );
  },
);
