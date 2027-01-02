import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/listbox/Listbox.tla.ts";
const kernel = "packages/core/src/listbox-states.ts";
const listbox = "packages/core/src/Listbox.tsx";
const page = "packages/core/tests/listbox-model.browser.test.tsx";
const onThePage = {
  file: page,
  test: "a Listbox takes every step of its model from every state: which options it shows, chooses and disables, and the hidden input",
};

type Edit = { file: string; replace: string; with: string };

const ruleBreak = (name: string, why: string, edit: Edit, saying: string) => ({
  name,
  why,
  edits: [edit],
  steps: [{ run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying }] } }],
});

const codeBreak = (name: string, why: string, edit: Edit) => ({
  name,
  why,
  edits: [edit],
  steps: [{ run: { tool: "vitest" as const, files: [page] }, expect: { fail: [onThePage] } }],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    ruleBreak(
      "a search drops the chosen options it hides",
      "People search for one more option, and must not lose the ones they chose before.",
      { file: kernel, replace: "!isShown(value) || asked", with: "asked" },
      "AValueThatTheSearchHidesStaysChosen",
    ),
    ruleBreak(
      "the keys for all options pass the limit",
      "An app that sets a limit gets no more values than that.",
      { file: kernel, replace: "added.slice(0, Math.max(0, most - kept.length))", with: "added" },
      "AChoiceNeverGrowsPastTheLimit",
    ),
    ruleBreak(
      "a full list takes one more option",
      "A full list takes no other option, and still gives up one it has.",
      { file: kernel, replace: "held.length >= most", with: "held.length > most" },
      "AFullListTakesNoOtherValueAndGivesUpItsOwn",
    ),
    ruleBreak(
      "a new value goes to the front",
      "The values stand in the order they were chosen in, so an app can show the last one.",
      {
        file: kernel,
        replace: "[...kept, ...added.slice(0, Math.max(0, most - kept.length))]",
        with: "[...added.slice(0, Math.max(0, most - kept.length)), ...kept]",
      },
      "APressFlipsItsOwnOptionAlone",
    ),
    ruleBreak(
      "the model keeps a value the app took as the list's own",
      "The model's rule on the list's own values must fail when a press the app takes changes them too.",
      {
        file: model,
        replace: "  app = afterAPress(item);\n",
        with: "  app = afterAPress(item);\n  own = app;\n",
      },
      "theOwnValueWaitsWhileTheAppHolds",
    ),
    ruleBreak(
      "the model lets a read-only list take a press",
      "The model's rule on a list that keeps its value must fail when a press passes it.",
      { file: model, replace: "!isStill() && canTake(", with: "canTake(" },
      "aStillListKeepsItsOwnValue",
    ),
    codeBreak(
      "a full list leaves its other options enabled",
      "An option that cannot be chosen is disabled, so nobody presses it for nothing.",
      {
        file: listbox,
        replace: "disabled === true || isOverTheMost(chosen(), value, most())",
        with: "disabled === true",
      },
    ),
    codeBreak(
      "a read-only list takes a press",
      "A read-only list keeps its value, whatever is pressed.",
      { file: listbox, replace: "readOnly: props.readOnly,", with: "readOnly: false," },
    ),
  ],
});
