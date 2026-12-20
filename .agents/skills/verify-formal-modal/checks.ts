import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.modal;
const kernel = "packages/core/src/modal-states.ts";
const base = "packages/core/src/modal-base.ts";
const differential = "tests/formal-differential.test.ts";
const replayFiles = ["apps/playground/tests/modal.model.e2e.ts"];
const replay =
  "the modal model takes, from each state it reaches, the onClose call and the mounted content that the kernel in packages/core/src/modal-states.ts gives for an Escape, a press outside, the Close button, typing, the end of the exit transition and a switch of keepMounted";
const pageReplay = { tool: "e2e", files: replayFiles, timeoutMs: 600_000 } as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    pageReplay,
  ],
  breaks: [
    {
      name: "Escape closes the Modal with closeOnEscape off",
      why: "With closeOnEscape false, Escape calls no onClose, so the Modal stays open and the app keeps it recorded as opened.",
      edits: [
        {
          file: kernel,
          replace: '  return reason !== "escape-key" || closeOnEscape;',
          with: "  return true;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
        {
          run: pageReplay,
          expect: {
            fail: [
              {
                file: replayFiles[0],
                test: "in the playground's Modal, with the Modal open, the app recording it opened, Press outside closes, Keep mounted on, and the Name field empty, press Escape: with the Modal open, the app recording it opened, Press outside closes, Keep mounted on, and the Name field empty",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a kept Modal unmounts its content when it closes",
      why: "keepMounted keeps the content of a closed Modal mounted, so what the user typed is still there when it opens again.",
      edits: [{ file: kernel, replace: "  return keepMounted || shown;", with: "  return shown;" }],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
        {
          run: pageReplay,
          expect: {
            fail: [
              {
                file: replayFiles[0],
                test: "in the playground's Modal, with the Modal open, the app recording it opened, Escape closes, Press outside closes, Keep mounted on, and the Name field holding text, press the Close button: with the Modal closed, the app recording it closed, Escape closes, Press outside closes, Keep mounted on, and the Name field holding text",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a press outside closes the Modal with closeOnClickOutside off",
      why: "With closeOnClickOutside false, the dialog behaviour refuses a press outside, so the Modal stays open and calls no onClose.",
      edits: [
        {
          file: base,
          replace: "closeOnOutsidePress: props.closeOnClickOutside,",
          with: "closeOnOutsidePress: true,",
        },
      ],
      steps: [
        {
          run: pageReplay,
          expect: {
            fail: [
              {
                file: replayFiles[0],
                test: "in the playground's Modal, with the Modal open, the app recording it opened, Escape closes, Keep mounted on, and the Name field empty, press outside the dialog: with the Modal open, the app recording it opened, Escape closes, Keep mounted on, and the Name field empty",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the model has Escape close the Modal with closeOnEscape off",
      why: "The model's rule that Escape closes the Modal exactly while closeOnEscape is on must fail when Escape always closes it.",
      edits: [
        {
          file: model,
          replace: 'CallsOnClose(reason) == reason # "escape-key" \\/ escapeCloses',
          with: "CallsOnClose(reason) == TRUE",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant aModalClosesWhereverItIsAllowedTo is violated" }],
          },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the model empties a kept Modal's Name field when its exit transition ends",
      why: "The model's rule that the text goes only with the content must fail when a kept Modal loses it.",
      edits: [
        {
          file: model,
          replace: "  /\\ typed' = (typed /\\ MountsContent(keepMounted, FALSE))",
          with: "  /\\ typed' = FALSE",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Action property theTextGoesOnlyWithTheContent is violated" },
            ],
          },
        },
      ],
    },
    {
      name: "the model has Escape close nothing",
      why: "The model's rule that Escape closes the Modal while closeOnEscape is on must fail when Escape never closes it.",
      edits: [
        {
          file: model,
          replace: 'CallsOnClose(reason) == reason # "escape-key" \\/ escapeCloses',
          with: 'CallsOnClose(reason) == reason # "escape-key"',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant aModalClosesWhereverItIsAllowedTo is violated" }],
          },
        },
      ],
    },
    {
      name: "the model has the Close button close nothing",
      why: "The model's rule that the Close button always closes the Modal must fail when it changes nothing.",
      edits: [
        {
          file: model,
          replace: 'closeButton == dialog = "open" /\\ AsksToClose("close-press")',
          with: 'closeButton == dialog = "open" /\\ UNCHANGED vars',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant aModalClosesWhereverItIsAllowedTo is violated" }],
          },
        },
      ],
    },
    {
      name: "the model closes the Modal on a press that starts inside and ends outside",
      why: "The model's rule that such a drag never closes the Modal must fail when it does.",
      edits: [
        {
          file: model,
          replace: 'dragOut == dialog = "open" /\\ UNCHANGED vars',
          with: 'dragOut == dialog = "open" /\\ AsksToClose("outside-press")',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Action property aPressStartingInsideNeverCloses is violated",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the model closes the Modal on a press inside",
      why: "The model's rule that a press inside the dialog never closes the Modal must fail when it does, and the replay must refuse a step the code never takes.",
      edits: [
        {
          file: model,
          replace: 'pressInside == dialog = "open" /\\ UNCHANGED vars',
          with: 'pressInside == dialog = "open" /\\ AsksToClose("close-press")',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Action property aPressStartingInsideNeverCloses is violated",
              },
            ],
          },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
  ],
});
