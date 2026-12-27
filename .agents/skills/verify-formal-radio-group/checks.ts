import { type FormalModel, formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const { radioGroup, radioCards } = formalModels;
const kernel = "packages/core/src/radio-group-states.ts";
const differential = "tests/formal-radio-group-differential.test.ts";
const page = "packages/core/tests/radio-group-model.browser.test.tsx";
const groupReplay = {
  file: differential,
  test: "the radio group model takes, from each state it reaches, the steps that the kernel in packages/core/src/radio-group-states.ts gives for a press, a value of the app, a change of the rules and a look",
};
const cardsReplay = {
  file: differential,
  test: "the radio cards model takes, from each state it reaches, the steps that the kernels in packages/core/src/radio-group-states.ts and packages/core/src/roving-step.ts give for Tab, an arrow key, a value of the app and a card that is disabled or enabled",
};
const groupOnThePage = {
  file: page,
  test: "a Radio.Group of two radios and a card takes every step of its model from every state: the chosen radio, what is disabled and the card",
};
const cardsOnThePage = {
  file: page,
  test: "a Radio.Group of cards takes every step of its model from every state: the chosen card, the tab stop and the focus",
};

const modelBreak = (
  model: FormalModel,
  name: string,
  why: string,
  replace: string,
  by: string,
  saying: string,
) => ({
  name,
  why,
  edits: [{ file: model, replace, with: by }],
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
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    codeBreak(
      "a read-only group takes a press",
      "A read-only group keeps its value, whatever is pressed.",
      { file: kernel, replace: "readOnly ? undefined : pressed", with: "pressed" },
      groupReplay,
    ),
    codeBreak(
      "Tab reaches the first card and not the chosen one",
      "A keyboard user comes back to the choice they made.",
      {
        file: kernel,
        replace: "enabled.find(({ checked }) => checked) ?? enabled[0]",
        with: "enabled[0]",
      },
      cardsReplay,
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
    modelBreak(
      radioGroup,
      "the model chooses a value that no control has",
      "The model's rule on the kind of each variable must fail when a press gives another value than the ones there are.",
      'THEN value ELSE item\n',
      'THEN value ELSE "d"\n',
      "Invariant theStateIsTyped is violated",
    ),
    modelBreak(
      radioGroup,
      "the model owes no look after a press",
      "The model's rule that a group at rest shows its value must fail when a refused press owes no look.",
      "owed' = (item \\in Radios \\/ owed)",
      "owed' = owed",
      "Invariant aSettledGroupShowsItsValue is violated",
    ),
    modelBreak(
      radioGroup,
      "the model lets a press change nothing",
      "The model's rule on the control pressed must fail when a press keeps the value.",
      'IF rule = "readOnly" THEN value ELSE item',
      "value",
      "Action property aPressChoosesItsOwnItem is violated",
    ),
    modelBreak(
      radioGroup,
      "the model lets a read-only group change",
      "The model's rule on a read-only group must fail when a press changes its value.",
      'IF rule = "readOnly" THEN value ELSE item',
      "item",
      "Action property aReadOnlyGroupKeepsItsValue is violated",
    ),
    modelBreak(
      radioGroup,
      "the model lets a refused press through",
      "The model's rule on a refused press must fail when the app has the value it refused.",
      "  /\\ Chooses(item, app)\n  /\\ UNCHANGED <<own, app, rule>>",
      "  /\\ app' = item\n  /\\ Chooses(item, app')\n  /\\ UNCHANGED <<own, rule>>",
      "Action property aRefusedPressKeepsTheValue is violated",
    ),
    modelBreak(
      radioGroup,
      "the model lets a radio of a disabled group be pressed",
      "The model's rule on a disabled group must fail when its radios take a press.",
      'rule # "disabled" /\\ ticked # item',
      "ticked # item",
      "Action property aDisabledGroupTakesNoPressOfARadio is violated",
    ),
    modelBreak(
      radioGroup,
      "the model keeps a value the app took as the group's own",
      "The model's rule on the group's own value must fail when a press the app takes changes it too.",
      "  /\\ Chooses(item, app')\n  /\\ UNCHANGED <<own, rule>>",
      "  /\\ Chooses(item, app')\n  /\\ own' = app'\n  /\\ UNCHANGED rule",
      "Action property theOwnValueWaitsWhileTheAppHolds is violated",
    ),
    modelBreak(
      radioGroup,
      "the model lets an owed look wait for ever",
      "The model's rule that an owed look comes must fail when nothing makes the look happen.",
      " /\\ WF_vars(look)",
      "",
      "Temporal property anOwedLookComes was violated",
    ),
    modelBreak(
      radioCards,
      "the model lets the focus go to no card",
      "The model's rule on the kind of each variable must fail when Tab reaches a card that is not there.",
      "  /\\ focus' = Stop\n",
      "  /\\ focus' = \"d\"\n",
      "Invariant theStateIsTyped is violated",
    ),
    modelBreak(
      radioCards,
      "the model has no tab stop until a card is chosen",
      "The model's rule that Tab reaches the group must fail when a group with no choice has no stop.",
      "THEN value ELSE FirstEnabled",
      'THEN value ELSE "none"',
      "Invariant tabReachesTheGroupWhileACardIsEnabled is violated",
    ),
    modelBreak(
      radioCards,
      "the model's tab stop is always the first card",
      "The model's rule on the tab stop must fail when Tab passes by the chosen card.",
      "Stop == IF value \\in Enabled THEN value ELSE FirstEnabled",
      "Stop == FirstEnabled",
      "Invariant theChosenCardIsTheTabStop is violated",
    ),
    modelBreak(
      radioCards,
      "the model disables the card that has the focus",
      "The model's rule on the focus must fail when a card with the focus is disabled.",
      "  /\\ focus # card\n",
      "",
      "Invariant theFocusIsNeverOnADisabledCard is violated",
    ),
    modelBreak(
      radioCards,
      "the model's arrow key moves the focus alone",
      "The model's rule that the focus and the choice move together must fail when the value stays.",
      "  /\\ value' = focus'\n  /\\ UNCHANGED off",
      "  /\\ UNCHANGED <<value, off>>",
      "Action property anArrowChoosesTheCardItFocuses is violated",
    ),
    modelBreak(
      radioCards,
      "the model's arrow key stays on its card",
      "The model's rule that an arrow key leaves the card must fail when it goes nowhere.",
      "Beside(from, by) == Walked(from, StepsTo(from, by) * by)",
      "Beside(from, by) == from",
      "Action property anArrowGoesToTheNextEnabledCard is violated",
    ),
    modelBreak(
      radioCards,
      "the model's arrow key stops at a disabled card",
      "The model's rule on disabled cards must fail when an arrow key goes to the card beside it, whatever it is.",
      "Beside(from, by) == Walked(from, StepsTo(from, by) * by)",
      "Beside(from, by) == Walked(from, by)",
      "Invariant theFocusIsNeverOnADisabledCard is violated",
    ),
    modelBreak(
      radioCards,
      "the model's arrow key goes the other way",
      "The model's rule on the next card must fail when an arrow key goes to the enabled card before it.",
      "Beside(from, by) == Walked(from, StepsTo(from, by) * by)",
      "Beside(from, by) == Walked(from, StepsTo(from, 3 - by) * (3 - by))",
      "Action property anArrowGoesToTheNextEnabledCard is violated",
    ),
    modelBreak(
      radioCards,
      "the model chooses a card when Tab reaches it",
      "The model's rule that Tab chooses nothing must fail when it chooses.",
      "  /\\ focus' = Stop\n  /\\ UNCHANGED <<value, off>>",
      "  /\\ focus' = Stop\n  /\\ value' = Stop\n  /\\ UNCHANGED off",
      "Action property aPassOfTheFocusChoosesNothing is violated",
    ),
  ],
});
