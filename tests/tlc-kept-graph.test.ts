import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, vi } from "vite-plus/test";
import { treeAsWritten } from "#/scripts/formal/paths.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const model = "formal/Counter.tla.ts";
const kernel = "formal/step.ts";

function counterTo(size: number, limit: number): string {
  return [
    `// ${randomUUID()}`,
    'import { next } from "./step.ts";',
    "let count = 0;",
    `export const up = () => { count = next(count) % ${size}; };`,
    `export const staysLow = () => count < ${limit};`,
    "",
  ].join("\n");
}

const treeOf = (counter: string) => ({
  "package.json": '{"type":"module"}',
  [kernel]: "export const next = (count: number) => count + 1;\n",
  [model]: counter,
});

const notRun = "tla-ts did not finish";

async function withoutTheChecker<T>(run: () => Promise<T>): Promise<T> {
  vi.stubEnv("NODE_OPTIONS", "--require=/no/checker/here.cjs");
  try {
    return await run();
  } finally {
    vi.unstubAllEnvs();
  }
}

test(
  "tla-ts gives the state graph of a model once and the graph is read again while neither the model nor a file it imports changes, and an edit of one of them makes tla-ts run again",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    await inTemporaryTree(treeOf(counterTo(3, 3)), async (root) => {
      const graph = () => checkedGraph(model, { root });
      await expect(withoutTheChecker(graph)).rejects.toThrow(notRun);

      const first = await graph();
      expect(first.states.size).toBe(3);
      expect(await withoutTheChecker(graph)).toEqual(first);

      writeFileSync(join(root, kernel), "export const next = (count: number) => 1 + count;\n");
      await expect(withoutTheChecker(graph)).rejects.toThrow(notRun);

      writeFileSync(join(root, model), counterTo(5, 5));
      await expect(withoutTheChecker(graph)).rejects.toThrow(notRun);
      expect((await graph()).states.size).toBe(5);
    });
  },
);

test(
  "a model edited while tla-ts checks it gets a graph of its own, and the graph of its old text when it is put back",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    const before = counterTo(3, 3);
    await inTemporaryTree(treeOf(before), async (root) => {
      const asked = checkedGraph(model, { root });
      writeFileSync(join(root, model), counterTo(5, 5));
      await asked;
      expect((await checkedGraph(model, { root })).states.size).toBe(5);

      writeFileSync(join(root, model), before);
      expect((await checkedGraph(model, { root })).states.size).toBe(3);
    });
  },
);

test(
  "the graph of a model that breaks a rule is refused each time it is asked for",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    await inTemporaryTree(treeOf(counterTo(3, 2)), async (root) => {
      for (const _ of [1, 2]) {
        await expect(checkedGraph(model, { root })).rejects.toThrow("staysLow broke");
      }
    });
  },
);

test("a copy that StrykerJS changes reads the state graph of the code as it is written, without the counters that StrykerJS puts in", () => {
  const written = join("/", "code", "osechi-ui");
  expect(treeAsWritten(join(written, ".stryker-tmp", "sandbox-a1B2c3"))).toBe(written);
  expect(treeAsWritten(written)).toBe(written);
});
