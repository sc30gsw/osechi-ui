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
  "tla-ts gives the state graph of a model once and the graph is read again while no file beside the model changes, and an edit of the model or of its config makes tla-ts run again",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    await inTemporaryTree(
      { [model]: counterTo(3, 3), "formal/Counter.cfg": config },
      async (root) => {
        const graph = () => checkedGraph(model, { root });
        await expect(withoutTheChecker(graph)).rejects.toThrow(notRun);

        const first = await graph();
        expect(first.states.size).toBe(3);
        expect(await withoutTheChecker(graph)).toEqual(first);

        writeFileSync(join(root, "formal/Counter.cfg"), `${config}\n`);
        await expect(withoutTheChecker(graph)).rejects.toThrow(notRun);

        writeFileSync(join(root, model), counterTo(5, 5));
        await expect(withoutTheChecker(graph)).rejects.toThrow(notRun);
        expect((await graph()).states.size).toBe(5);
      },
    );
  },
);

test(
  "a model edited while tla-ts checks it gets a graph of its own, not the one that was asked for before the edit",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    await inTemporaryTree(
      { [model]: counterTo(3, 3), "formal/Counter.cfg": config },
      async (root) => {
        const asked = checkedGraph(model, { root });
        writeFileSync(join(root, model), counterTo(5, 5));
        expect((await asked).states.size).toBe(3);
        expect((await checkedGraph(model, { root })).states.size).toBe(5);
      },
    );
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

test(
  "a model in TypeScript edited while tla-ts checks it and then put back gets the graph of the text it has",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    const typeScriptModel = "formal/Count.tla.ts";
    const countTo = (size: number, run: string) =>
      `// ${run}\nlet count = 0;\nexport const up = () => { count = (count + 1) % ${size}; };\n`;
    const three = countTo(3, randomUUID());
    await inTemporaryTree(
      { "package.json": '{"type":"module"}', [typeScriptModel]: three },
      async (root) => {
        const asked = checkedGraph(typeScriptModel, { root });
        writeFileSync(join(root, typeScriptModel), countTo(5, randomUUID()));
        await asked;
        writeFileSync(join(root, typeScriptModel), three);

        expect((await checkedGraph(typeScriptModel, { root })).states.size).toBe(3);
      },
    );
  },
);
