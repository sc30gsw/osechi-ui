export type ModalCloseReason =
  | "trigger-press"
  | "close-press"
  | "outside-press"
  | "escape-key"
  | "parent-close"
  | "back"
  | "action"
  | "shortcut"
  | "swipe"
  | "imperative";

export function callsOnClose(reason: ModalCloseReason, closeOnEscape: boolean): boolean {
  return reason !== "escape-key" || closeOnEscape;
}

export function mountsContent(keepMounted: boolean, shown: boolean): boolean {
  return keepMounted || shown;
}
