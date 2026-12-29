import { relative } from "node:path";
import { BaseSequencer } from "vite-plus/test/node";
import type { TestSpecification } from "vite-plus/test/node";
import { tasksOfShard } from "#/scripts/skill-check-costs.ts";
import { testSeconds } from "#/scripts/test-seconds.ts";

const projectsOfOtherJobs = /^(stories\b.*|story spec)$/;
const secondsOfAShortFile = 1;

function secondsOf({ project, moduleId }: TestSpecification): number {
  return (
    testSeconds[project.name]?.[relative(project.config.root, moduleId)] ?? secondsOfAShortFile
  );
}

export class ShardSequencer extends BaseSequencer {
  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { shard } = this.ctx.config;
    if (shard === undefined) return files;
    const storiesElsewhere = process.env.OSECHI_STORIES_ELSEWHERE === "1";
    const tasks = files
      .filter(({ project }) => !(storiesElsewhere && projectsOfOtherJobs.test(project.name)))
      .map((spec) => ({
        spec,
        project: spec.project.name,
        file: relative(spec.project.config.root, spec.moduleId),
      }))
      .sort((a, b) => compared(a.project, b.project) || compared(a.file, b.file))
      .map(({ spec }, order) => ({ spec, order, cost: secondsOf(spec) }));
    return tasksOfShard(tasks, shard).map(({ spec }) => spec);
  }

  override async sort(files: TestSpecification[]): Promise<TestSpecification[]> {
    const sorted = await super.sort(files);
    if (process.env.OSECHI_MUTATED_PACKAGE === undefined) return sorted;
    return sorted.toSorted(
      (a, b) =>
        a.project.config.sequence.groupOrder - b.project.config.sequence.groupOrder ||
        compared(a.project.name, b.project.name) ||
        secondsOf(a) - secondsOf(b),
    );
  }
}

function compared(a: string, b: string): number {
  return Number(a > b) - Number(a < b);
}
