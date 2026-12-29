import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "One Modal whose app holds opened, under closeOnEscape, closeOnClickOutside and keepMounted";

type ModalVars = {
  dialog: TlaValue;
  escapeCloses: TlaValue;
  outsideCloses: TlaValue;
  keepMounted: TlaValue;
  typed: TlaValue;
};

const dialogWords: Record<string, string> = {
  open: "Open",
  closing: "Closing",
  closed: "Closed",
};

export function state(vars: ModalVars): string[] {
  const dialog = dialogWords[stringIn(vars.dialog, "the Modal view")];
  if (dialog === undefined) throw new Error("the Modal model holds a dialog the view lacks.");
  return [dialog, vars.typed === true ? "The Name field holds text" : "The Name field is empty"];
}

export function step(action: string, from: ModalVars): string {
  if (action === "open") return "you press Open modal";
  if (action === "escape") {
    return from.escapeCloses === true
      ? "you press Escape [while Escape closes is on]"
      : "you press Escape [while Escape closes is off]";
  }
  if (action === "pressOutside") {
    return from.outsideCloses === true
      ? "you press outside the dialog [while Press outside closes is on]"
      : "you press outside the dialog [while Press outside closes is off]";
  }
  if (action === "closeButton") return "you press Close";
  if (action === "pressInside") return "you press inside the dialog";
  if (action === "dragOut") return "you press inside the dialog and release outside it";
  if (action === "typeText") return "you type in the Name field";
  if (action === "exitEnds") return "the exit transition ends";
  if (action === "toggleEscape") return "you switch Escape closes";
  if (action === "toggleOutside") return "you switch Press outside closes";
  if (action === "toggleKeep") return "you switch Keep mounted";
  throw new Error(`${action} is no action of the Modal model.`);
}
