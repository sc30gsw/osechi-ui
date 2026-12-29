import {
  answerToEdit,
  shownText,
  textOnceChosen,
  textToTell,
  valueOnceSubmitted,
} from "#/packages/core/src/select-states.ts";

type Choice = "Apple" | "Banana";

let searchable!: boolean;
let deselects!: boolean;
let readOnly!: boolean;
let takes!: boolean;
let known = false;
let opened = false;
let held: "none" | Choice = "Apple";
let typed: "none" | "a" = "none";
let told: "" | "a" | Choice = "";

const typedNow = () => (typed === "none" ? undefined : typed);
const valueNow = () => (held === "none" ? null : held);
const labelNow = () => (known && held !== "none" ? held : undefined);
const shownNow = () => shownText({ typed: typedNow(), value: valueNow(), label: labelNow() });

const settle = (wasTyped: string | undefined, value: Choice | null, label: string | undefined) => {
  const next = textOnceChosen(
    { typed: wasTyped, value, label },
    { value: valueNow(), label: labelNow() },
  );
  typed = next.typed === undefined ? "none" : "a";
  const wanted = textToTell(next, told);
  if (wanted !== undefined) told = wanted as typeof told;
};

const hold = (next: Choice | null) => {
  held = next === null ? "none" : next;
};

export const type = () => {
  const answer = answerToEdit("typed", { searchable, readOnly, named: false });
  if ((answer === "search") !== (searchable && !readOnly)) {
    throw new Error("onlyASearchableFieldTakesTyping");
  }
  if (answer !== "search") return;
  typed = "a";
  told = "a";
  opened = true;
};

export const fill = (choice: Choice) => {
  if (!known) return;
  const answer = answerToEdit("filled", { searchable, readOnly, named: true });
  if ((answer === "choose") === readOnly) throw new Error("aFilledLabelChoosesItsOption");
  if (answer !== "choose") return;
  const value = valueNow();
  const label = labelNow();
  if (takes) hold(choice);
  settle(undefined, value, label);
  opened = false;
};

export const choose = (choice: Choice) => {
  if (!opened || !known) return;
  const value = valueNow();
  const label = labelNow();
  const takesBack = deselects && typed === "none";
  const next = valueOnceSubmitted(value, choice, takesBack);
  if (next !== (takesBack && value === choice ? null : choice)) {
    throw new Error("aChosenOptionIsTheValueOrLeavesIt");
  }
  if (takes) hold(next);
  settle(undefined, value, label);
  opened = false;
};

export const press = () => {
  if (readOnly) return;
  opened = searchable || !opened;
};

export const escape = () => {
  if (!opened) return;
  opened = false;
};

export const leave = () => {
  settle(undefined, valueNow(), labelNow());
  opened = false;
};

export const clear = () => {
  if (readOnly || held === "none") return;
  const value = valueNow();
  const label = labelNow();
  if (takes) hold(null);
  settle(undefined, value, label);
};

export const write = (next: "none" | Choice) => {
  if (next === held) return;
  const wasTyped = typedNow();
  const value = valueNow();
  const label = labelNow();
  held = next;
  settle(wasTyped, value, label);
  if (typed !== "none") throw new Error("anotherValueDropsTheTypedText");
};

export const load = () => {
  if (known) return;
  const wasTyped = typedNow();
  const value = valueNow();
  known = true;
  settle(wasTyped, value, undefined);
  if (typedNow() !== wasTyped) throw new Error("optionsThatLoadLeaveTheTypedText");
};

export const theAppIsToldTheTextTheFieldShows = () => told === shownNow();

export const theFieldShowsTheTypedTextOrTheLabel = () =>
  shownNow() === (typed !== "none" ? "a" : known && held !== "none" ? held : "");

export const onlyASearchableFieldHoldsTypedText = () =>
  typed === "none" || (searchable && !readOnly);

export const aReadOnlyFieldStaysShut = () => !readOnly || !opened;
