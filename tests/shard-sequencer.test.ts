import type { TestSpecification, Vitest } from "vite-plus/test/node";
import { expect, test } from "vite-plus/test";
import config from "#/vite.config.ts";

const Sequencer = config.test?.sequence?.sequencer;
const root = "/repository";
const engines = ["chromium", "firefox", "webkit"];
const files = Array.from({ length: 9 }, (_, index) => `${root}/packages/p${index}/a.test.ts`);
const pairs = files.flatMap((file) => engines.map((name) => `${file} ${name}`)).sort();

function specifications(order: string[]): TestSpecification[] {
  return files.flatMap((moduleId) =>
    order.map((name) => ({ moduleId, project: { name } }) as TestSpecification),
  );
}

async function shardOf(index: number, count: number, order: string[]): Promise<string[]> {
  if (Sequencer === undefined) throw new Error("the root configuration sets no sequencer");
  const chosen = await new Sequencer({
    config: { root, shard: { index, count } },
  } as Vitest).shard(specifications(order));
  return chosen.map((spec) => `${spec.moduleId} ${spec.project.name}`);
}

test(
  "jobs that find the browser projects of one file in different orders together run each file in each project once",
  { tags: ["rule:pull-request-push-main"] },
  async () => {
    const orders = [engines, [...engines].reverse(), ["firefox", "webkit", "chromium"]];
    const shards = await Promise.all(
      [4, 5, 7].flatMap((count) =>
        Array.from({ length: count }, (_, index) =>
          shardOf(index + 1, count, orders[index % orders.length] ?? engines),
        ),
      ),
    );
    const counts = [4, 5, 7];
    let from = 0;
    for (const count of counts) {
      const together = shards.slice(from, from + count).flat();
      from += count;
      expect(together.sort()).toEqual(pairs);
    }
  },
);
