import { describe } from "vite-plus/test";
import { functionSpecs } from "#/spec/registry.ts";
import { runFunctionSpecs } from "#/spec/runner.ts";
import { isReached } from "../../../tests/support/reached-components.ts";

describe("function specs", { tags: ["rule:function-spec-shared-foundations"] }, () => {
  runFunctionSpecs(functionSpecs.filter(([section]) => isReached(section)));
});
