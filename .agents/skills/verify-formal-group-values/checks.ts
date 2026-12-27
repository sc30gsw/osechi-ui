import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.groupValues;
const kernel = "packages/core/src/group-values-states.ts";
const held = "packages/core/src/held-checked.ts";
const box = "packages/core/src/Checkbox.tsx";
const toggle = "packages/core/src/Switch.tsx";
const differential = "tests/formal-group-values-differential.test.ts";
const page = "packages/core/tests/group-values-model.browser.test.tsx";
const replay =
  "the group values model takes, from each state it reaches, the steps that the kernel in packages/core/src/group-values-states.ts gives for a press, a value of the app, a change of the rules and a look";
const boxesOnThePage =
  "a Checkbox.Group with a box and a card takes every step of its model from every state: what each control shows, whether it is disabled, and the hidden input";
const switchesOnThePage =
  "a Switch.Group with two switches takes every step of its model from every state: what each control shows, whether it is disabled, and the hidden input";

const modelBreak = (name: string, why: string, replace: string, by: string, saying: string) => ({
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

const kernelReplay = { file: differential, test: replay };
const browserReplay = { file: page, test: boxesOnThePage };
const switchReplay = { file: page, test: switchesOnThePage };

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    codeBreak(
      "a read-only group takes a press",
      "A read-only group keeps its values, whatever is pressed.",
      { file: kernel, replace: "if (rules.readOnly || isFull(", with: "if (isFull(" },
      kernelReplay,
    ),
    codeBreak(
      "a new value goes to the front",
      "The values stand in the order they were pressed in, so an app can show the last one.",
      { file: kernel, replace: "[...values, item]", with: "[item, ...values]" },
      kernelReplay,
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
    modelBreak(
      "the model adds a value that no control has",
      "The model's rule on the kind of each variable must fail when a press adds another value than the one pressed.",
      "  ELSE Append(list, item)",
      '  ELSE Append(list, "b")',
      "Invariant theStateIsTyped is violated",
    ),
    modelBreak(
      "the model owes no look after a press",
      "The model's rule that a settled box shows the value must fail when a refused press owes no look.",
      `owed' = (item = "a" \\/ owed)`,
      "owed' = owed",
      "Invariant aSettledBoxShowsTheValue is violated",
    ),
    modelBreak(
      "the model lets a press pass the limit",
      "The model's rule on the limit must fail when a full group takes one more value.",
      `IF rule = "readOnly" \\/ IsFull(list, item) THEN list`,
      `IF rule = "readOnly" THEN list`,
      "Action property aPressNeverGoesOverTheLimit is violated",
    ),
    modelBreak(
      "the model locks the chosen values of a full group",
      "The model's rule that a full group still gives up a value must fail when a full group refuses every press.",
      `rule = "limit" /\\ ~Has(list, item) /\\ Len(list) >= Limit`,
      `rule = "limit" /\\ Len(list) >= Limit`,
      "Invariant aFullGroupStillGivesUpAValue is violated",
    ),
    modelBreak(
      "the model lets a read-only group change",
      "The model's rule on a read-only group must fail when a press changes its values.",
      `IF rule = "readOnly" \\/ IsFull(list, item) THEN list`,
      "IF IsFull(list, item) THEN list",
      "Action property aReadOnlyGroupKeepsItsValue is violated",
    ),
    modelBreak(
      "the model lets the box of a disabled group be pressed",
      "The model's rule on a disabled group must fail when only a full group locks its boxes.",
      `Locked(list, item) == rule = "disabled" \\/ IsFull(list, item)`,
      "Locked(list, item) == IsFull(list, item)",
      "Action property aDisabledGroupTakesNoPressOfABox is violated",
    ),
    modelBreak(
      "the model puts a new value first",
      "The model's rule on the order must fail when a press puts its value before the others.",
      "  ELSE Append(list, item)",
      "  ELSE <<item>> \\o list",
      "Action property aPressChangesOneValueAndKeepsTheOrder is violated",
    ),
    modelBreak(
      "the model never adds the value of the control pressed",
      "The model's rule on the control pressed must fail when a press of one that is not chosen changes nothing.",
      "  ELSE Append(list, item)",
      "  ELSE list",
      "Action property aPressFlipsItsOwnItemAlone is violated",
    ),
    modelBreak(
      "the model keeps a value the app took as the group's own",
      "The model's rule on the group's own values must fail when a press the app takes changes them too.",
      "  /\\ Toggles(item, app')\n  /\\ UNCHANGED <<own, rule>>",
      "  /\\ Toggles(item, app')\n  /\\ own' = app'\n  /\\ UNCHANGED rule",
      "Action property theOwnValueWaitsWhileTheAppHolds is violated",
    ),
    modelBreak(
      "the model lets an owed look wait for ever",
      "The model's rule that an owed look comes must fail when nothing makes the look happen.",
      " /\\ WF_vars(look)",
      "",
      "Temporal property anOwedLookComes was violated",
    ),
  ],
});
