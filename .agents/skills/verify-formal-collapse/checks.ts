import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/collapse/Collapse.tla.ts";
const kernel = "packages/core/src/collapse-states.ts";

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
      name: "a late end of an interrupted change is reported",
      why: "A wait of an interrupted change must report nothing, even when expanded has the same value again.",
      edits: [
        {
          file: kernel,
          replace: "  return !removed && now === change;",
          with: "  return !removed && now.moving && now.expanded === change.expanded;",
        },
      ],
      steps: [modelRun("atRestItShowsExactlyWhatExpandedSays")],
    },
    {
      name: "a removed Collapse reports its end",
      why: "A Collapse that left the page reports nothing.",
      edits: [
        {
          file: kernel,
          replace: "  return !removed && now === change;",
          with: "  return now === change;",
        },
      ],
      steps: [modelRun("aRemovedCollapseReportsNothing")],
    },
    {
      name: "a change does not move",
      why: "Each change of expanded moves, so onTransitionStart is called and the content is cut.",
      edits: [
        {
          file: kernel,
          replace: "{ expanded, moving: last !== undefined }",
          with: "{ expanded, moving: false }",
        },
      ],
      steps: [modelRun("everyChangeStarts")],
    },
    {
      name: "the content goes at the start of a collapse",
      why: "Content that is not kept stays until the collapse has ended.",
      edits: [
        {
          file: kernel,
          replace: "  return keepMounted || expanded || shown;",
          with: "  return keepMounted || expanded;",
        },
      ],
      steps: [modelRun("contentStaysWhileExpandedOrShown")],
    },
    {
      name: "the size of a change never arrives",
      why: "The rule that a change left alone ends must fail when nothing is owed the size.",
      edits: [{ file: model, replace: "/** @fair */\nexport const settle", with: "export const settle" }],
      steps: [modelRun("theSizeOfAChangeArrives")],
    },
  ],
});
