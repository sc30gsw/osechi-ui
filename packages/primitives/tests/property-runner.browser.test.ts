import { describe } from "vite-plus/test";
import "#/tests/support/browser-harness.ts";
import { definePropertyRunnerTests } from "../../../tests/support/property-runner-cases.ts";

describe("property runner", { tags: ["rule:test-runs-generated-property"] }, () => {
  definePropertyRunnerTests();
});
