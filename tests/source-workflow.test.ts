import { expect, test, vi } from "vite-plus/test";
import { otherEnginesJob, shardsOf, storiesJobs } from "#/tests/support/verify-jobs.ts";
import { workflowAt } from "#/tests/support/workflows.ts";

type Shell = (parts: TemplateStringsArray, ...values: unknown[]) => Promise<{ stdout: string }>;

type SourceJob = {
  steps?: readonly {
    name?: string;
    do?: (ctx: { inputs: object; matrix: object; sh: Shell }) => unknown;
  }[];
  matrix?: Record<string, readonly unknown[]>;
  matrixInclude?: readonly Record<string, unknown>[];
};

type GitHubJob = {
  needs?: string[];
  strategy?: {
    matrix?: { include?: Record<string, unknown>[] } & Record<string, unknown>;
  };
};

async function sourceWorkflow() {
  const jobs = new Map<string, SourceJob>();
  const required = new Map<string, readonly string[]>();
  const workflow = {
    job(name: string, job: SourceJob) {
      jobs.set(name, job);
      return workflow;
    },
    requireAll(name: string, rule: { needs: readonly string[] }) {
      required.set(name, rule.needs);
      return workflow;
    },
  };
  vi.resetModules();
  vi.doMock("@tanstack-source/ci", () => ({
    action: () => ({}),
    artifact: () => ({}),
    manual: () => ({}),
    defineWorkflow: () => workflow,
  }));
  await import("#/.source/workflows/ci.ts");
  return { jobs, required };
}

test(
  "the workflow of TanStack Source requires every job of CI but the one of the other engines, with the same end-to-end cells and as many test shards",
  { tags: ["rule:pull-request-push-main"] },
  async () => {
    const { jobs, required } = await sourceWorkflow();
    const github = workflowAt(".github/workflows/ci.yml").jobs as Record<string, GitHubJob>;

    const cells = github.e2e?.strategy?.matrix?.include;
    const shards = github.test?.strategy?.matrix;

    expect(github.verify?.needs?.length).toBeGreaterThan(0);
    expect(cells?.length).toBeGreaterThan(0);
    expect(shards).toBeDefined();
    expect(required.get("verify")?.toSorted()).toEqual(
      [
        ...(github.verify?.needs ?? []).filter((name) => name !== otherEnginesJob),
        "fixes",
      ].toSorted(),
    );
    expect(jobs.get("e2e")?.matrixInclude).toEqual(cells);
    expect(jobs.get("test")?.matrix).toEqual(shards);
    expect(jobs.get("stories-webkit")?.matrix).toEqual(github["stories-webkit"]?.strategy?.matrix);
  },
);

test.for(storiesJobs)(
  "the $name job of TanStack Source runs its projects in its engines",
  { tags: ["rule:pull-request-push-main"] },
  async ({ name, engines, projects, leastShards }) => {
    const { jobs } = await sourceWorkflow();
    const commands: string[] = [];
    const count = shardsOf(workflowAt(".github/workflows/ci.yml"), name).length;
    const shard = leastShards === undefined ? [] : [`--shard=1/${count}`];
    const sh: Shell = (parts, ...values) => {
      commands.push(String.raw({ raw: parts }, ...values.map((value) => [value].flat().join(" "))));
      return Promise.resolve({ stdout: "" });
    };

    await jobs
      .get(name)
      ?.steps?.find((step) => step.name === "Stories")
      ?.do?.({ inputs: { base: "main" }, matrix: { shard: 1 }, sh });

    expect(commands).toContain(`vp exec playwright install --with-deps ${engines.join(" ")}`);
    expect(commands.at(-1)).toContain(`OSECHI_ENGINES=${engines.join(" ")} `);
    expect(commands.at(-1)).toMatch(
      new RegExp(
        `vp test ${RegExp.escape([...projects.map((each) => `--project ${each}`), ...shard].join(" "))}$`,
      ),
    );
  },
);
