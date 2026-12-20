import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.seam;
const kernel = "packages/core/src/seam-states.ts";
const differential = "tests/formal-differential.test.ts";
const replay =
  "the seam model takes, from each state it reaches, the id, the class and the handlers that the kernel in packages/core/src/seam-states.ts gives when the part is bound";

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
  ],
  breaks: [
    {
      name: "the SDK hears an event whose default is already prevented",
      why: "An event whose default was prevented before it reached the part still reaches the consumer and the component, and not the SDK.",
      edits: [
        {
          file: kernel,
          replace: "  return !stopped && !(isSdk && defaultPrevented);",
          with: "  return !stopped;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the part takes the SDK's id over the consumer's",
      why: "The id on the part is the consumer's, else the component's, else the SDK's.",
      edits: [
        {
          file: kernel,
          replace: "  return styled ?? component ?? sdk;",
          with: "  return sdk ?? styled ?? component;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the model lets the SDK hear a prevented event",
      why: "The model's rule that the SDK never hears a prevented event must fail when the SDK hears it.",
      edits: [
        {
          file: model,
          replace: "  /\\ ~(isSdk /\\ prevented)",
          with: "  /\\ TRUE",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: { fail: [{ file: model, saying: "theSdkNeverHearsAPreventedEvent" }] },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "a handler that prevents the default still lets the next handler run",
      why: "Dispatch stops after the first handler that prevents the default.",
      edits: [
        {
          file: kernel,
          replace: "  return !before && after;",
          with: "  return false;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
  ],
});
