import { describe } from "vite-plus/test";
import { lookSpecs } from "#/spec/registry.ts";
import { runLookSpecs } from "#/spec/runner.ts";

describe("look specs", { tags: ["rule:look-spec-component-packages"] }, () => {
  runLookSpecs(lookSpecs);
});
