import { skillChecks } from "#/scripts/skill-checks.ts";

const radioGroup = "formal/radio-group/RadioGroup.tla.ts";
const radioCards = "formal/radio-group/RadioCards.tla.ts";
const kernel = "packages/core/src/radio-group-states.ts";
const page = "packages/core/tests/radio-group-model.browser.test.tsx";
const groupOnThePage = {
  file: page,
  test: "a Radio.Group of two radios and a card takes every step of its model from every state: the chosen radio, what is disabled and the card",
};
const cardsOnThePage = {
  file: page,
  test: "a Radio.Group of cards takes every step of its model from every state: the chosen card, the tab stop and the focus",
};

const ruleBreak = (
  name: string,
  why: string,
  edit: { file: string; replace: string; with: string },
  model: typeof radioGroup | typeof radioCards,
  saying: string,
) => ({
  name,
  why,
  edits: [edit],
  steps: [{ run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying }] } }],
});

const codeBreak = (
  name: string,
  why: string,
  edit: { file: string; replace: string; with: string },
  test: { file: string; test: string },
) => ({
  name,
  why,
  edits: [edit],
  steps: [{ run: { tool: "vitest" as const, files: [test.file] }, expect: { fail: [test] } }],
});

export default skillChecks({
  run: [
    { tool: "tlc", model: radioGroup },
    { tool: "tlc", model: radioCards },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    ruleBreak(
      "a read-only group takes a press",
      "A read-only group keeps its value, whatever is pressed.",
      { file: kernel, replace: "readOnly ? undefined : pressed", with: "pressed" },
      radioGroup,
      "aPressChoosesItsOwnItemUnlessReadOnly",
    ),
    ruleBreak(
      "Tab reaches the first card and not the chosen one",
      "A keyboard user comes back to the choice they made.",
      {
        file: kernel,
        replace: "enabled.find(({ checked }) => checked) ?? enabled[0]",
        with: "enabled[0]",
      },
      radioCards,
      "theChosenCardIsTheTabStop",
    ),
    codeBreak(
      "a refused press gives nothing back to the radio that lost the choice",
      "The browser takes the choice from the other radio, so that radio must look at the value again too.",
      {
        file: "packages/core/src/Radio.tsx",
        replace: "showEveryRadioAgain(event.currentTarget);",
        with: "showAfterTheEvent();",
      },
      groupOnThePage,
    ),
    codeBreak(
      "a disabled group leaves its radios enabled",
      "A radio of a disabled group takes no press.",
      {
        file: "packages/core/src/Radio.tsx",
        replace: "props.disabled === true || group?.disabled() === true",
        with: "props.disabled === true",
      },
      groupOnThePage,
    ),
    codeBreak(
      "an arrow key moves the focus and chooses nothing",
      "In a group of radios the focus and the choice move together.",
      {
        file: "packages/core/src/radio-arrows.ts",
        replace: "  else group.pressByKey(reached, event.isTrusted);\n",
        with: "",
      },
      cardsOnThePage,
    ),
    ruleBreak(
      "Tab reaches no card until one is chosen",
      "Tab reaches the first enabled card of a group with no choice.",
      { file: kernel, replace: "?? enabled[0]", with: "" },
      radioCards,
      "tabReachesTheGroupWhileACardIsEnabled",
    ),
    ruleBreak(
      "an arrow key stops at a disabled card",
      "An arrow key goes to the next enabled card, round the ends.",
      { file: "packages/core/src/roving-step.ts", replace: "walk.find((index) => disabled[index] === false) ?? from", with: "walk[0] ?? from" },
      radioCards,
      "anArrowGoesToTheNextEnabledCard",
    ),
    ruleBreak(
      "the model owes no look after a press",
      "The model's rule that a group at rest shows its value must fail when a refused press owes no look.",
      { file: radioGroup, replace: "    owed = true;\n", with: "" },
      radioGroup,
      "aSettledGroupShowsItsValue",
    ),
    ruleBreak(
      "the model lets a refused press through",
      "The model's rule on a refused press must fail when the app has the value it refused.",
      { file: radioGroup, replace: "choose(item, () => {});", with: "choose(item, (value) => {\n    app = value;\n  });" },
      radioGroup,
      "aRefusedPressKeepsTheValue",
    ),
    ruleBreak(
      "the model keeps a value the app took as the group's own",
      "The model's rule on the group's own value must fail when a press the app takes changes it too.",
      { file: radioGroup, replace: "    app = value;\n", with: "    app = value;\n    own = value;\n" },
      radioGroup,
      "theOwnValueWaitsWhileTheAppHolds",
    ),
    ruleBreak(
      "the model lets an owed look wait for ever",
      "The model's rule that an owed look comes must fail when nothing makes the look happen.",
      { file: radioGroup, replace: "/** @fair */\nexport const look", with: "export const look" },
      radioGroup,
      "anOwedLookComes",
    ),
    ruleBreak(
      "the model disables the card that has the focus",
      "The model's rule on the focus must fail when a card with the focus is disabled.",
      { file: radioCards, replace: "  if (focus === card) return;\n", with: "" },
      radioCards,
      "theFocusIsNeverOnADisabledCard",
    ),
    ruleBreak(
      "the model's arrow key moves the focus alone",
      "The model's rule that the focus and the choice move together must fail when the value stays.",
      { file: radioCards, replace: "  value = focus;\n", with: "" },
      radioCards,
      "anArrowChoosesTheCardItFocuses",
    ),
    ruleBreak(
      "the model lets a radio of a disabled group be pressed",
      "The model's rule on a disabled group must fail when its radios take a press.",
      { file: radioGroup, replace: '(rule !== "disabled" && ticked !== item)', with: "ticked !== item" },
      radioGroup,
      "aDisabledGroupTakesNoPressOfARadio",
    ),
    ruleBreak(
      "the model chooses a card when Tab reaches it",
      "The model's rule that Tab chooses nothing must fail when it chooses.",
      { file: radioCards, replace: "  focus = stopNow();\n", with: "  focus = stopNow();\n  value = focus;\n" },
      radioCards,
      "aPassOfTheFocusChoosesNothing",
    ),
  ],
});
