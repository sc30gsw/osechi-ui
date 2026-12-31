import { TLA } from "tla";

type Dates = "none" | "first" | "last";
type Text = Dates | "other";

let value!: Dates;
let beside!: Dates;
let valueHeld!: boolean;
let openedHeld!: boolean;
let fixOnBlur!: boolean;
let canEmpty!: boolean;
let opened = false;
let typed: Text | "nothing" = "nothing";
let asked: Dates | "nothing" = "nothing";

if (beside !== value) process.exit();

const shown = (isOpen: boolean) => (openedHeld ? opened : isOpen);

const written = (text: Text | "nothing", date: Dates, ask: Dates | "nothing") => {
  const next = ask === "nothing" || valueHeld ? value : ask;
  asked = ask;
  typed = text;
  beside = text === "nothing" ? next : date;
  value = next;
};

export const open = () => {
  if (opened) return;
  asked = "nothing";
  opened = shown(true);
};

export const dismiss = () => {
  if (!opened) return;
  asked = "nothing";
  opened = shown(false);
};

export const blur = () => {
  asked = "nothing";
  opened = shown(false);
  if (fixOnBlur) {
    typed = "nothing";
    beside = value;
  }
};

export const write = (text: Text) => {
  opened = shown(true);
  if (text === "other" || (text === "none" && !canEmpty)) written(text, value, "nothing");
  else written(text, text, text);
};

export const choose = (date: Dates) => {
  if (!opened || (date === "none" && !canEmpty)) return;
  opened = shown(false);
  written("nothing", date, date);
};

export const clear = () => {
  if (!canEmpty || value === "none") return;
  opened = shown(false);
  written("nothing", "none", "none");
};

export const give = (date: Dates) => {
  if (date === value) return;
  asked = "nothing";
  if (beside !== date) typed = "nothing";
  beside = date;
  value = date;
};

export const show = () => {
  if (!openedHeld) return;
  asked = "nothing";
  opened = !opened;
};

export const aTextWithADateIsTheValueOfAnInputThatHoldsItsOwn = () =>
  valueHeld || (typed !== "first" && typed !== "last") || value === typed;

export const aTextWithoutADateAsksForNothing = () => typed !== "other" || asked === "nothing";

export const onlyAnInputThatCanBeEmptyAsksForNoDate = () => canEmpty || asked !== "none";

type Before = { opened: boolean; value: Dates; beside: Dates; typed: Text | "nothing" };

export const aValueFromElsewhereReplacesTheText = TLA.always(
  (before: Pick<Before, "value" | "beside">) =>
    value === before.value || asked !== "nothing" || typed === "nothing" || before.beside === value,
);

export const aHeldValueChangesOnlyFromOutside = TLA.always(
  (before: Pick<Before, "value">) => !valueHeld || value === before.value || asked === "nothing",
);

export const aHeldDropdownChangesOnlyFromOutside = TLA.always(
  (before: Before) =>
    !openedHeld ||
    opened === before.opened ||
    (asked === "nothing" && typed === before.typed && value === before.value),
);
