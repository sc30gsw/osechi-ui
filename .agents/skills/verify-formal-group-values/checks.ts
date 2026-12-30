import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/group-values/GroupValues.tla.ts";
const kernel = "packages/core/src/group-values-states.ts";
const held = "packages/core/src/held-checked.ts";
const box = "packages/core/src/Checkbox.tsx";
const toggle = "packages/core/src/Switch.tsx";
const page = "packages/core/tests/group-values-model.browser.test.tsx";
const boxesOnThePage =
  "a Checkbox.Group with a box and a card takes every step of its model from every state: what each control shows, whether it is disabled, and the hidden input";
const switchesOnThePage =
  "a Switch.Group with two switches takes every step of its model from every state: what each control shows, whether it is disabled, and the hidden input";

const ruleBreak = (
  name: string,
  why: string,
  edit: { file: string; replace: string; with: string },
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

const browserReplay = { file: page, test: boxesOnThePage };
const switchReplay = { file: page, test: switchesOnThePage };

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    ruleBreak(
      "a read-only group takes a press",
      "A read-only group keeps its values, whatever is pressed.",
      { file: kernel, replace: "if (rules.readOnly || isFull(", with: "if (isFull(" },
      "aPressFlipsItsOwnItemAloneWithinTheRules",
    ),
    ruleBreak(
      "a new value goes to the front",
      "The values stand in the order they were pressed in, so an app can show the last one.",
      { file: kernel, replace: "[...values, item]", with: "[item, ...values]" },
      "aPressFlipsItsOwnItemAloneWithinTheRules",
    ),
    ruleBreak(
      "a full group takes one more value",
      "A full group takes no other value, and still gives up one it has.",
      { file: kernel, replace: "return values.length >= maxSelectedValues;", with: "return values.length > maxSelectedValues;" },
      "aPressFlipsItsOwnItemAloneWithinTheRules",
    ),
    ruleBreak(
      "a disabled group leaves its boxes enabled",
      "A box of a disabled group cannot be pressed.",
      { file: kernel, replace: "return rules.disabled || isFull(", with: "return isFull(" },
      "aBoxIsLockedInADisabledOrAFullGroupAlone",
    ),
    codeBreak(
      "a press the app refuses leaves its tick",
      "The browser ticks a box before the app hears of it, so the box looks at the value again after the event.",
      { file: held, replace: "setTimeout(() => show(", with: "void (() => show(" },
      browserReplay,
    ),
    codeBreak(
      "a full group leaves its other boxes enabled",
      "A box that can take no tick is disabled, so nobody presses it for nothing.",
      {
        file: box,
        replace: "props.disabled === true || group?.locks(groupValue()) === true",
        with: "props.disabled === true",
      },
      browserReplay,
    ),
    codeBreak(
      "a full group leaves its other switches enabled",
      "A switch that cannot be turned on is disabled, so nobody presses it for nothing.",
      {
        file: toggle,
        replace: "props.disabled === true || group?.locks(value()) === true",
        with: "props.disabled === true",
      },
      switchReplay,
    ),
    ruleBreak(
      "the model owes no look after a press",
      "The model's rule that a settled box shows the value must fail when a refused press owes no look.",
      { file: model, replace: '  owed = owed || item === "a";\n', with: "" },
      "aSettledBoxShowsTheValue",
    ),
    ruleBreak(
      "the model keeps a value the app took as the group's own",
      "The model's rule on the group's own values must fail when a press the app takes changes them too.",
      { file: model, replace: "  app = listAfter(item);\n", with: "  app = listAfter(item);\n  own = app;\n" },
      "theOwnValueWaitsWhileTheAppHolds",
    ),
    ruleBreak(
      "the model lets an owed look wait for ever",
      "The model's rule that an owed look comes must fail when nothing makes the look happen.",
      { file: model, replace: "/** @fair */\nexport const look", with: "export const look" },
      "anOwedLookComes",
    ),
  ],
});
