import { parseAction } from "#/scripts/formal/state-graph.ts";
import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the pin input view";

export const title =
  "What the cells of one PinInput show as its app, its user and its form change it";

type Vars = {
  page: TlaValue;
  app: TlaValue;
  cells: TlaValue;
  shows: TlaValue;
  focus: TlaValue;
  announced: TlaValue;
  completed: TlaValue;
};

const rowOf = (row: TlaValue) => Object.values(row as Readonly<Record<string, string>>);

export function state({ page, cells, shows }: Vars): string {
  if (page === "left") return "The PinInput has left the page";
  const code = rowOf(cells);
  const shown = rowOf(shows);
  if (code.some((cell, at) => cell !== shown[at])) {
    return "A cell shows a typed text that is not in the code";
  }
  const filled = code.filter((cell) => cell !== "none").length;
  if (filled === 0) return "Every cell is empty";
  return filled === code.length ? "Every cell is filled" : "Some cells are filled";
}

const steps: Readonly<Record<string, string>> = {
  type: "a character is typed in an empty cell or in place of another",
  add: "a character is typed after the one the cell shows",
  typeAgain: "the character the cell shows is typed",
  mistype: "a character the type refuses is typed in an empty cell or in place of another",
  addWrong: "a character the type refuses is typed after the one the cell shows",
  erase: "Delete is pressed",
  backspace: "Backspace is pressed in a filled cell",
  backOver: "Backspace is pressed in an empty cell",
  right: "ArrowRight is pressed",
  left: "ArrowLeft is pressed",
  pasteTwo: "a code of two is pasted",
  pasteAll: "a whole code is pasted",
  blur: "the focus goes elsewhere",
  press: "another cell is pressed",
  write: "the app writes another code",
  resetTheForm: "the form is reset",
  settle: "the cells show the code again",
  leave: "the app takes the PinInput away",
};

export function step(action: string, from: Vars, to: Vars): string {
  const { action: name, parameters } = parseAction(action);
  const answer = parameters.at(-1);
  const told = steps[name];
  if (told === undefined) throw new Error(`${action} is no action of the pin input model.`);
  if (stringIn(from.app, where) === "free" || (answer !== "taken" && answer !== "refused")) {
    return told;
  }
  const completes = to.completed === true ? ", told complete" : "";
  return `${told}${completes}, and the app ${answer === "taken" ? "takes it" : "keeps its code"}`;
}
