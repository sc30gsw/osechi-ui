import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "One Combobox of three options with the second disabled, on a field that loops";

type ComboboxVars = {
  opened: TlaValue;
  mark: TlaValue;
};

const where = "the Combobox view";

const optionOf = (place: TlaValue) => {
  const at = numberIn(place, where);
  return at === -1 ? "none" : `option ${at + 1}`;
};

export function state({ opened, mark }: ComboboxVars): string {
  const selected = optionOf(mark);
  return `${opened === true ? "Open" : "Closed"}, ${selected === "none" ? "no option" : selected} selected`;
}

const steps: Readonly<Record<string, string>> = {
  arrowDown: "you press ArrowDown",
  arrowUp: "you press ArrowUp",
  home: "you press Home",
  end: "you press End",
  enter: "you press Enter",
  space: "you press Space",
  escape: "you press Escape",
  appToggles: "the app opens or closes it",
  selectFirst: "the app selects the first option",
  selectLast: "the app selects the last option",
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
