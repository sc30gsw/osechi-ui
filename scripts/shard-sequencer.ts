import { BaseSequencer } from "vite-plus/test/node";
import type { TestSpecification } from "vite-plus/test/node";

const projectsOfTheStoriesJob = /^(stories\b.*|story spec)$/;

export class ShardSequencer extends BaseSequencer {
  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const storiesElsewhere = process.env.OSECHI_STORIES_ELSEWHERE === "1";
    return super.shard(
      files
        .filter(({ project }) => !(storiesElsewhere && projectsOfTheStoriesJob.test(project.name)))
        .sort(
          (a, b) =>
            Number(a.project.name > b.project.name) - Number(a.project.name < b.project.name),
        ),
    );
  }
}
