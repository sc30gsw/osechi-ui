import { expect, test, vi } from "vite-plus/test";
import { workflowAt } from "#/tests/support/workflows.ts";

type SourceJob = {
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
  const required: string[] = [];
  const workflow = {
    job(name: string, job: SourceJob) {
      jobs.set(name, job);
      return workflow;
    },
    requireAll(_name: string, rule: { needs: readonly string[] }) {
      required.push(...rule.needs);
      return workflow;
    },
  };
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
  "the workflow of TanStack Source requires every job that CI requires, with the same end-to-end cells and as many test shards",
  { tags: ["rule:pull-request-push-main"] },
  async () => {
    const { jobs, required } = await sourceWorkflow();
    const github = workflowAt(".github/workflows/ci.yml").jobs as Record<string, GitHubJob>;

    expect(required).toEqual(expect.arrayContaining(github.verify?.needs ?? []));
    expect(github.verify?.needs?.length).toBeGreaterThan(0);
    expect(jobs.get("e2e")?.matrixInclude).toEqual(github.e2e?.strategy?.matrix?.include);
    expect(jobs.get("test")?.matrix).toEqual(github.test?.strategy?.matrix);
  },
);
