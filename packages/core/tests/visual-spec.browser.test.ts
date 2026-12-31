import { describe } from "vite-plus/test";
import { lookSpecs } from "#/spec/registry.ts";
import { runLookSpecs } from "#/spec/runner.ts";
import { isReached } from "../../../tests/support/reached-components.ts";

describe("look specs", { tags: ["rule:look-spec-component-packages"] }, () => {
  runLookSpecs(lookSpecs.filter(([section]) => isReached(section)));
});
