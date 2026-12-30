import { TLA } from "tla";
import {
  afterSignal,
  type SliderDrag,
  type SliderSignal,
} from "#/packages/core/src/slider-states.ts";

type Value = 0 | 1 | 2;
type Maybe = Value | "none";

let owner!: "slider" | "takingApp" | "refusingApp";
let isOff!: boolean;
let value: Value = 0;
let drag: SliderDrag = "resting";
let asked: Maybe = "none";
let changed: Maybe = "none";
let ended: Maybe = "none";

const maybe = (told: number | undefined): Maybe => (told === undefined ? "none" : (told as Value));

const take = (signal: SliderSignal) => {
  const step = afterSignal(drag, signal, isOff);
  const wanted = maybe(step.change);
  drag = step.drag;
  changed = owner === "slider" && wanted === value ? "none" : wanted;
  ended = maybe(step.end);
  if (wanted !== "none" && owner !== "refusingApp") value = wanted;
};

const isTold = (to: Value) => !isOff && (owner !== "slider" || value !== to);

const isPressed = () => drag !== "resting";

export const press = () => {
  if (isOff || isPressed()) return;
  asked = "none";
  take({ name: "press" });
  if (!isPressed()) throw new Error("aPressStartsADrag");
};

export const dragTo = (to: Value) => {
  if (!isPressed()) return;
  const tells = isTold(to);
  if (!isOff) asked = to;
  take({ name: "drag", to });
  if (changed !== (tells ? to : "none")) throw new Error("aDragTellsEachNewValue");
  if (ended !== "none") throw new Error("aDragEndsNothing");
};

export const key = (to: Value) => {
  const tells = isTold(to);
  if (!isOff) asked = to;
  take({ name: "key", to });
  if (changed !== (tells ? to : "none")) throw new Error("aKeyTellsEachNewValue");
  if (ended !== (isOff ? "none" : to)) throw new Error("aKeyEndsAtOnce");
};

export const release = () => {
  if (!isPressed()) return;
  take({ name: "release" });
};
TLA.fair(release);

export const switchOff = () => {
  isOff = !isOff;
  changed = "none";
  ended = "none";
};

export const appWrites = (next: Value) => {
  if (owner === "slider") return;
  value = next;
  changed = "none";
  ended = "none";
};

export const anOffSliderCallsNothing = () => !isOff || (changed === "none" && ended === "none");

export const anEndGivesTheLastValueAskedFor = () => ended === "none" || ended === asked;

export const aDragHoldsTheLastValueAskedFor = () =>
  drag === "resting" || (drag === "pressed" ? asked === "none" : drag === asked);

export const onlyAnAppThatTakesOrTheSliderItselfMovesTheValue = TLA.always(
  (before: { value: Value; drag: SliderDrag }) =>
    before.value === value || owner !== "refusingApp" || (changed === "none" && ended === "none"),
);

export const aChangeToAnotherValueIsTold = TLA.always(
  (before: { value: Value }) => owner !== "slider" || before.value === value || changed === value,
);

export const aReleaseEndsWhatWasAskedFor = TLA.always(
  (before: { drag: SliderDrag; isOff: boolean }) =>
    before.drag === "resting" ||
    drag !== "resting" ||
    before.isOff ||
    ended === (before.drag === "pressed" ? "none" : before.drag),
);

export const onlyAPressStartsADrag = TLA.always(
  (before: { drag: SliderDrag }) =>
    before.drag !== "resting" || drag === "resting" || drag === "pressed",
);

const rests = () => drag === "resting";

export const aDragEnds = TLA.leadsTo(() => !rests(), rests);
