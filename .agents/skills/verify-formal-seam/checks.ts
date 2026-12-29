import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/seam/Seam.tla.ts";
const kernel = "packages/core/src/seam-states.ts";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
      steps: [modelRun("handlersRunInOrderUntilOnePrevents")],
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
      steps: [modelRun("thePartTakesTheFirstIdGiven")],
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
      steps: [modelRun("handlersRunInOrderUntilOnePrevents")],
    },
  ],
});
