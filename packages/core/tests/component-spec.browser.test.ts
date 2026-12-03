import { describe } from "vite-plus/test";
import { functionSpecs } from "#/spec/registry.ts";
import { runFunctionSpecs } from "#/spec/runner.ts";

describe("function specs", { tags: ["rule:function-spec-shared-foundations"] }, () => {
  runFunctionSpecs(functionSpecs);
});
