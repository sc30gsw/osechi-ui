import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the editable focus view";

export const title = "Where focus is as the reader edits a value in place";

const steps: Readonly<Record<string, string>> = {
  tab_to_preview: "you tab to the preview",
  click_preview: "you click the preview",
  dblclick_preview: "you double-click the preview",
  key_on_preview: "you press Enter on the preview",
  press_edit: "you press the edit button",
  tab_to_trigger: "you tab to a button beside the field",
  tab_to_field: "you go back to the field",
  leave: "you move the focus out of it",
  key_enter: "you press Enter in the field",
  key_escape: "you press Escape in the field",
  press_submit: "you press the submit button",
  press_cancel: "you press the cancel button",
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
