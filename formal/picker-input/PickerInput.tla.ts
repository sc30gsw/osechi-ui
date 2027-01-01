import { TLA } from "tla";

type Type = "default" | "multiple" | "range";
type Dates = "none" | "first" | "last";
type Asked = Dates | "nothing";

let type!: Type;
let value!: Dates;
let valueHeld!: boolean;
let openedHeld!: boolean;
let drafting!: boolean;
let closeOnChange!: boolean;
let draft!: Dates;
let opened = false;
let asked: Asked = "nothing";
let asksToEmpty = false;

if (draft !== value) process.exit();

const isHalf = (dates: Asked) => type === "range" && dates === "first";
const closed = (isAsked: boolean) => opened && (!isAsked || openedHeld);
const closes = (dates: Dates) =>
  closeOnChange && (type === "default" || (type === "range" && dates === "last"));
const taken = (dates: Dates) => (valueHeld ? value : dates);

const settle = (isOpen: boolean, dates: Dates, ask: Asked) => {
  asksToEmpty = opened && !isOpen && isHalf(dates);
  const next = asksToEmpty && !valueHeld ? "none" : dates;
  if (isOpen !== opened || next !== value) draft = next;
  asked = ask;
  opened = isOpen;
  value = next;
};

export const open = () => {
  if (!opened) settle(!openedHeld, value, "nothing");
};

export const choose = (dates: Dates) => {
  if (!opened) return;
  if (drafting) {
    draft = dates;
    asked = "nothing";
    asksToEmpty = false;
  } else {
    settle(closed(closes(dates)), taken(dates), dates);
  }
};

export const submit = () => {
  if (!opened || !drafting || isHalf(draft)) return;
  settle(closed(true), taken(draft), draft === value ? "nothing" : draft);
};

export const clear = () => {
  if (value !== "none") settle(closed(closes("none")), taken("none"), "none");
};

export const dismiss = () => {
  if (opened) settle(closed(true), value, "nothing");
};

export const show = () => {
  if (openedHeld && !opened) settle(true, value, "nothing");
};

export const hide = () => {
  if (openedHeld && opened) settle(false, value, "nothing");
};

export const give = (dates: Dates) => {
  if (valueHeld) settle(opened, dates, "nothing");
};

export const aClosedDropdownHoldsNoDraft = () => opened || draft === value;

export const onlyAShownDraftDiffersFromTheValue = () => draft === value || (opened && drafting);

export const anInputTakesWhatItAsksForLast = () =>
  valueHeld || (asked === "nothing" && !asksToEmpty) || value === (asksToEmpty ? "none" : asked);

export const theSubmitButtonNeverAsksForHalfARange = () => !drafting || !isHalf(asked);

type Before = { opened: boolean; value: Dates; draft: Dates };

export const aDraftAsksForNothing = TLA.always(
  (before: Pick<Before, "opened" | "draft">) =>
    draft === before.draft || draft === value || (asked === "nothing" && opened === before.opened),
);

export const aHeldValueChangesOnlyFromOutside = TLA.always(
  (before: Pick<Before, "opened" | "value">) =>
    !valueHeld || value === before.value || (asked === "nothing" && opened === before.opened),
);

export const askingForDatesLeavesAHeldDropdown = TLA.always(
  (before: Pick<Before, "opened">) =>
    !openedHeld || opened === before.opened || asked === "none" || asked === "nothing",
);

export const aCloseLeavesNoHalfRange = TLA.always(
  (before: Pick<Before, "opened">) => valueHeld || opened || !before.opened || !isHalf(value),
);

export const severalDatesKeepTheDropdownOpen = TLA.always(
  (before: Pick<Before, "opened">) =>
    type !== "multiple" || drafting || opened || !before.opened || asked === "nothing",
);
