import { relative } from "node:path";
import { BaseSequencer } from "vite-plus/test/node";
import type { TestSpecification } from "vite-plus/test/node";
import { tasksOfShard } from "#/scripts/skill-check-costs.ts";
import { testSeconds } from "#/scripts/test-seconds.ts";

const projectsOfOtherJobs = /^(stories\b.*|story spec)$/;
const secondsOfAShortFile = 1;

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
      .map(({ spec, project, file }, order) => ({
        spec,
        order,
        cost: testSeconds[project]?.[file] ?? secondsOfAShortFile,
      }));
    return tasksOfShard(tasks, shard).map(({ spec }) => spec);
  }
}

function compared(a: string, b: string): number {
  return Number(a > b) - Number(a < b);
}
