import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.collapse;
const kernel = "packages/core/src/collapse-states.ts";
const differential = "tests/formal-differential.test.ts";
const replay =
  "the collapse model takes, from each state it reaches, the steps that the kernel in packages/core/src/collapse-states.ts gives";
const replayFails = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [replayFails],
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
      steps: [replayFails],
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
      steps: [replayFails],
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
      steps: [replayFails],
    },
    {
      name: "the model reports the end of an interrupted change",
      why: "The model's rule that an interrupted change never ends must fail when a stale wait reports one.",
      edits: [
        {
          file: model,
          replace:
            "  /\\ waits' = waits \\ {\"stale\"}\n  /\\ UNCHANGED <<expanded, moving, shown, kept, content, onPage, heard>>",
          with: "  /\\ waits' = waits \\ {\"stale\"}\n  /\\ heard' = IF onPage THEN \"end\" ELSE heard\n  /\\ moving' = (moving /\\ ~onPage)\n  /\\ UNCHANGED <<expanded, shown, kept, content, onPage>>",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Invariant atRestItShowsExactlyWhatExpandedSays is violated" },
            ],
          },
        },
        replayFails,
      ],
    },
    {
      name: "the model reports the end of a removed Collapse",
      why: "The model's rule that a removed Collapse reports nothing must fail when its wait reports an end.",
      edits: [
        {
          file: model,
          replace: "  /\\ heard' = IF onPage THEN \"end\" ELSE heard\n",
          with: "  /\\ heard' = \"end\"\n",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Invariant itMovesExactlyFromAStartToItsEnd is violated" },
            ],
          },
        },
      ],
    },
    {
      name: "the model drops the content at the start of a collapse",
      why: "The model's rule that shown content stays must fail when a change drops it.",
      edits: [
        {
          file: model,
          replace: "  /\\ content' = TRUE\n",
          with: "  /\\ content' = HoldsContent(kept, ~expanded, FALSE)\n",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Invariant contentStaysWhileExpandedOrShown is violated" },
            ],
          },
        },
      ],
    },
    {
      name: "the model's change never settles",
      why: "The model's rule that a change left alone ends must fail when nothing is owed the settle.",
      edits: [{ file: model, replace: " /\\ WF_vars(settle)", with: "" }],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Temporal property aChangeLeftAloneEnds was violated" }],
          },
        },
      ],
    },
  ],
});
