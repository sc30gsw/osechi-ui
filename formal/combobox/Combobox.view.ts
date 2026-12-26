import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "One Combobox of three options with the second disabled, on a field that loops";

type ComboboxVars = {
  opened: TlaValue;
  index: TlaValue;
  mark: TlaValue;
  named: TlaValue;
  waiting: TlaValue;
  clicked: TlaValue;
};

const where = "the Combobox view";

const optionOf = (place: TlaValue) => {
  const at = numberIn(place, where);
  return at === -1 ? "none" : `option ${at + 1}`;
};

const waits: Readonly<Record<string, string>> = {
  nothing: "nothing",
  selected: "a look for the selected option",
  active: "a look for the active option",
  activeOutrun: "a look for the active option, older than the selection",
};

export function state({ opened, index, mark, named, waiting, clicked }: ComboboxVars) {
  return {
    Dropdown: opened === true ? "open" : "closed",
    "Selected option": optionOf(mark),
    "Option the store counts from": optionOf(index),
    "Option the field names": optionOf(named),
    "Still to run": waits[stringIn(waiting, where)],
    "Option just clicked": optionOf(clicked),
  };
}

const steps: Readonly<Record<string, string>> = {
  arrowDown: "you press ArrowDown",
  arrowUp: "you press ArrowUp",
  enter: "you press Enter",
  space: "you press Space",
  escape: "you press Escape",
  appToggles: "the app opens or closes it",
  selectFirst: "the app selects the first option",
  reset: "the app drops the selection",
  askForSelected: "the app asks for the place of the selected option",
  askForActive: "the app asks for the place of the active option",
  settle: "the page updates",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the Combobox model.`);
  return told;
}
