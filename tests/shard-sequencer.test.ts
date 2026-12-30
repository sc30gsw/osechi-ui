import type { TestSpecification, Vitest } from "vite-plus/test/node";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { testSeconds } from "#/scripts/test-seconds.ts";
import { shardsOf } from "#/tests/support/verify-jobs.ts";
import { workflowAt } from "#/tests/support/workflows.ts";
import config, { configuredProjectNames } from "#/vite.config.ts";

const Sequencer = config.test?.sequence?.sequencer;
const root = "/repository";
const engines = ["chromium", "firefox", "webkit"];
const files = Array.from({ length: 9 }, (_, index) => `${root}/packages/p${index}/a.test.ts`);
const pairs = files.flatMap((file) => engines.map((name) => `${file} ${name}`)).sort();

function specifications(order: readonly string[]): TestSpecification[] {
  return files.flatMap((moduleId) =>
    order.map((name) => ({ moduleId, project: { name, config: { root } } }) as TestSpecification),
  );
}

async function shardOf(index: number, count: number, order: readonly string[]): Promise<string[]> {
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

test(
  "the shards of the measured files take the same seconds, to the length of the longest file",
  { tags: ["rule:pull-request-push-main"] },
  async () => {
    if (Sequencer === undefined) throw new Error("the root configuration sets no sequencer");
    const measured = Object.entries(testSeconds).flatMap(([name, seconds]) =>
      Object.entries(seconds).map(([file, cost]) => ({
        spec: {
          moduleId: `${root}/${file}`,
          project: { name, config: { root } },
        } as TestSpecification,
        cost,
      })),
    );
    const costOf = new Map(measured.map(({ spec, cost }) => [spec, cost]));
    const count = shardsOf(workflowAt(".github/workflows/ci.yml"), "test").length;

    const loads = await Promise.all(
      Array.from({ length: count }, async (_, at) => {
        const chosen = await new Sequencer({
          config: { root, shard: { index: at + 1, count } },
        } as Vitest).shard(measured.map(({ spec }) => spec));
        return chosen.reduce((sum, spec) => sum + (costOf.get(spec) ?? 0), 0);
      }),
    );

    const longest = Math.max(...measured.map(({ cost }) => cost));
    expect(measured.length).toBeGreaterThan(50);
    expect(Math.min(...loads)).toBeGreaterThan(longest);
    expect(Math.max(...loads) - Math.min(...loads)).toBeLessThan(longest / 10);
  },
);

test(
  "no story file has measured seconds, so the shards of the stories hold the same number of files",
  { tags: ["rule:pull-request-push-main"] },
  () => {
    expect(Object.keys(testSeconds).filter((project) => project.startsWith("stories"))).toEqual([]);
  },
);

test.for([
  ["leaves out the stories projects and the story spec, and nothing else", "1", false],
  ["keeps them", "", true],
] as const)(
  "a shard %s when OSECHI_STORIES_ELSEWHERE is %j",
  { tags: ["rule:pull-request-push-main"] },
  async ([, elsewhere, kept]) => {
    vi.stubEnv("OSECHI_STORIES_ELSEWHERE", elsewhere);
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });
    const { stories = [], others = [] } = Object.groupBy(configuredProjectNames(), (name) =>
      name.startsWith("stor") ? "stories" : "others",
    );

    const chosen = await shardOf(1, 1, [...stories, ...others]);

    const projects = new Set(chosen.map((entry) => entry.slice(entry.indexOf(" ") + 1)));
    expect(stories).toContain("story spec");
    expect(others).toContain("node");
    expect([...projects].sort()).toEqual([...others, ...(kept ? stories : [])].sort());
  },
);

test("a run that breaks a package's code runs the quickest test files first, since the first failing test ends it", async () => {
  if (Sequencer === undefined) throw new Error("the root configuration sets no sequencer");
  const project = "browser (chromium)";
  const measured = Object.entries(testSeconds[project] ?? {});
  const unmeasured = "packages/form/tests/unmeasured.browser.test.ts";
  const given = [unmeasured, ...measured.map(([file]) => file)].map(
    (file) =>
      ({
        moduleId: `${root}/${file}`,
        project: { name: project, config: { root, sequence: { groupOrder: 1 } } },
      }) as TestSpecification,
  );
  vi.stubEnv("OSECHI_MUTATED_PACKAGE", "carousel");
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });

  const sorted = await new Sequencer({
    config: { root },
    cache: { getTestSpecificationResult: () => ({ failed: false, duration: 1 }) },
  } as unknown as Vitest).sort(given);

  const [first, ...others] = sorted.map(({ moduleId }) => moduleId.slice(root.length + 1));
  expect(first).toBe(unmeasured);
  expect(others.map((file) => testSeconds[project]?.[file])).toEqual(
    measured.map(([, seconds]) => seconds).toSorted((a, b) => a - b),
  );
});
