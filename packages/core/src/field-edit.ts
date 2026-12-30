import type { SelectEdit } from "#/src/select-states.ts";

export function editOf(event: InputEvent, field: HTMLInputElement): SelectEdit {
  const root = field.getRootNode();
  const holder = root instanceof Document || root instanceof ShadowRoot ? root : document;
  if (holder.activeElement !== field) return "written";
  return !event.inputType || event.inputType === "insertReplacementText" ? "filled" : "typed";
}
