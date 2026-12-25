import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the dropzone view";

export const title = "What a dropzone shows, and which files reach your code";

const verdicts: Readonly<Record<string, string>> = {
  accept: "It shows that the files can be dropped",
  reject: "It shows that the files cannot be dropped",
};

type Vars = {
  seen: TlaValue;
  dialog: TlaValue;
  over: TlaValue;
  disabled: TlaValue;
  called: TlaValue;
};

export function state({ seen, dialog, over, disabled }: Vars): string {
  if (disabled === true) return "It is disabled";
  if (dialog === true) return "Its file dialog is open";
  if (over !== true) return "It waits for files";
  return verdicts[stringIn(seen, where)] ?? "A drag is over it, and it shows nothing yet";
}

const steps: Readonly<Record<string, string>> = {
  enter: "files are dragged over it",
  enterIgnored: "files are dragged over it, which it ignores",
  leave: "the files are dragged away",
  drop: "files are dropped",
  dropIgnored: "files are dropped, which it ignores",
  paste: "files are pasted",
  openDialog: "the user opens the file dialog",
  cancelDialog: "the user closes the dialog with no file",
  pick: "the user picks files",
  pickIgnored: "the user picks files, which it ignores",
  switchDisabled: "your code disables or enables it",
};

const verdictReads = ["idle", "accept", "reject"];

export function step(action: string, from: Vars, to: Vars): string {
  const [verb = ""] = action.split("_");
  if (verdictReads.includes(verb)) {
    return state(from) === state(to)
      ? "the browser tells it what is dragged"
      : "the browser tells it that something else is dragged";
  }
  if (verb === "arrive") {
    return to.called === 0
      ? "an earlier drop is read, and your code hears nothing"
      : "the last drop is read, and your code gets the files";
  }
  if (verb === "fail") return "the files cannot be read";
  const told = steps[verb];
  if (told === undefined) throw new Error(`${action} is no action of the dropzone model.`);
  return told;
}
