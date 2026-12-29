import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the editable focus view";

export const title = "Where focus is as the reader edits a value in place";

const steps: Readonly<Record<string, string>> = {
  tabToPreview: "you tab to the preview",
  clickPreview: "you click the preview",
  dblclickPreview: "you double-click the preview",
  keyOnPreview: "you press Enter on the preview",
  pressEdit: "you press the edit button",
  tabToTrigger: "you tab to a button beside the field",
  tabToField: "you go back to the field",
  leave: "you move the focus out of it",
  keyEnter: "you press Enter in the field",
  keyEscape: "you press Escape in the field",
  pressSubmit: "you press the submit button",
  pressCancel: "you press the cancel button",
};

type EditableFocusVars = { editing: TlaValue; focus: TlaValue };

const places: Readonly<Record<string, string>> = {
  outside: "focus is elsewhere",
  nowhere: "nothing has focus",
  preview: "focus is on the preview",
  field: "focus is in the field",
  trigger: "focus is on a button beside it",
  final: "focus is where the page wants it",
};

export function state({ editing, focus }: EditableFocusVars): string {
  return `${booleanIn(editing, where) ? "Editing" : "Showing"}, ${places[stringIn(focus, where)]}`;
}

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the editable focus model.`);
  return told;
}
