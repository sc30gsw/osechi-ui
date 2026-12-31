import { skillChecks } from "#/scripts/skill-checks.ts";

const typing = "formal/mentions/MentionsTyping.tla.ts";
const history = "formal/mentions/MentionsHistory.tla.ts";
const kernel = "packages/core/src/mentions-states.ts";
const textKernel = "packages/core/src/mention-text.ts";
const page = "packages/core/tests/mentions-model.browser.test.tsx";

const modelRun = (model: string, saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: typing },
    { tool: "tlc", model: history },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    {
      name: "a list opens inside a mention",
      why: "A mention is one piece, so nothing in it is a trigger that the user typed.",
      edits: [
        { file: textKernel, replace: "return isInAMention ? undefined : found;", with: "return found;" },
      ],
      steps: [modelRun(typing, "aListIsOpenOnlyAfterATriggerThatStartsAWord")],
    },
    {
      name: "the caret stays before what was put",
      why: "The user goes on typing after what the edit put in the text.",
      edits: [{ file: textKernel, replace: "start + inserted.length) };", with: "start) };" }],
      steps: [modelRun(typing, "theCaretIsAfterWhatTheEditPut")],
    },
    {
      name: "an edit after an undo keeps the texts that were ahead",
      why: "A redo after a new edit would bring back a text that no longer follows from it.",
      edits: [
        {
          file: kernel,
          replace: "[...entries.slice(0, at + 1), entry]",
          with: "[...entries, entry]",
        },
      ],
      steps: [
        modelRun(history, "anEditIsKeptAfterWhatWasShownAndTheTextsAheadAreDropped"),
      ],
    },
    {
      name: "a run that ends where it started is kept twice",
      why: "An undo that shows the same text looks like a key that does nothing.",
      edits: [
        {
          file: kernel,
          replace: "if (before.at(-1)?.value === entry.value) {",
          with: "if (before.length > entries.length) {",
        },
      ],
      steps: [
        modelRun(history, "anEditIsKeptAfterWhatWasShownAndTheTextsAheadAreDropped"),
      ],
    },
  ],
});
