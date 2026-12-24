import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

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

const filledIn = (row: TlaValue) => (row as string[]).filter((cell) => cell === "a").length;

const amounts = [
  "no cell is filled",
  "one cell is filled",
  "two cells are filled",
  "every cell is filled",
];

export function state({ page, cells, shows, focus }: Vars): string {
  if (page === "left") return "The PinInput has left the page";
  const shown = cells as string[];
  if (shown.some((cell, at) => cell !== (shows as string[])[at])) {
    return "A cell shows what was typed, and the app kept its code";
  }
  const amount = amounts[filledIn(cells)];
  const place = numberIn(focus, where);
  return place === 0
    ? `Without the focus: ${amount}`
    : `The focus is in cell ${String(place)}: ${amount}`;
}

const steps: Readonly<Record<string, string>> = {
  type: "a character is typed",
  typeAgain: "the character the cell shows is typed",
  mistype: "a character the type refuses is typed",
  delete: "Delete is pressed",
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
  const [name, answer] = action.split("_");
  const told = steps[name];
  if (told === undefined) throw new Error(`${action} is no action of the pin input model.`);
  if (stringIn(from.app, where) === "free" || (answer !== "taken" && answer !== "refused")) {
    return told;
  }
  const completes = to.completed === true ? ", told complete" : "";
  return `${told}${completes}, and the app ${answer === "taken" ? "takes it" : "keeps its code"}`;
}
