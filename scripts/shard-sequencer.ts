import { BaseSequencer } from "vite-plus/test/node";
import type { TestSpecification } from "vite-plus/test/node";

export class ShardSequencer extends BaseSequencer {
  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    return super.shard(
      [...files].sort(
        (a, b) => Number(a.project.name > b.project.name) - Number(a.project.name < b.project.name),
      ),
    );
  }
}
