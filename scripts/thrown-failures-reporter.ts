import { writeFileSync } from "node:fs";
import { relative } from "node:path";
import type { Reporter, TestCase, TestModule, Vitest } from "vite-plus/test/node";
import { thrownFailuresVariable, threwOf, type ThrownFailure } from "#/scripts/skill-checks.ts";

function nameOf(testCase: TestCase): string {
  const names = [testCase.name];
  let parent = testCase.parent;
  while (parent.type === "suite") {
    names.unshift(parent.name);
    parent = parent.parent;
  }
  return names.join(" ");
}

function thrownIn(root: string, testModule: TestModule): ThrownFailure[] {
  const file = relative(root, testModule.moduleId).replaceAll("\\", "/");
  return [...testModule.children.allTests()].flatMap((testCase) => {
    const result = testCase.result();
    if (result.state !== "failed") return [];
    const threw = threwOf(result.errors ?? []);
    return threw === undefined ? [] : [{ file, name: nameOf(testCase), threw }];
  });
}

export default class ThrownFailuresReporter implements Reporter {
  private root = "";

  onInit(vitest: Vitest): void {
    this.root = vitest.config.root;
  }

  onTestRunEnd(testModules: readonly TestModule[]): void {
    const file = process.env[thrownFailuresVariable];
    if (file === undefined) throw new Error(`Set ${thrownFailuresVariable} to the report's path.`);
    writeFileSync(
      file,
      JSON.stringify(testModules.flatMap((testModule) => thrownIn(this.root, testModule))),
    );
  }
}
