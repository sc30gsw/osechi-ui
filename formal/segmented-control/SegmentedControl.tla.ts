import { TLA } from "tla";
import {
  afterSegmentSignal,
  firstSegment,
  type SegmentSignal,
} from "#/packages/core/src/segmented-control-states.ts";

type Segment = "a" | "b";
type Value = Segment | "elsewhere";

let owner!: "control" | "takingApp" | "refusingApp";
let off!: Segment | "none";
let readOnly!: boolean;
let first!: Segment;
let value!: Value;
let asked: Segment | "none" = "none";

const segments = () => [
  { value: "a" as const, disabled: off === "a" },
  { value: "b" as const, disabled: off === "b" },
];

const firstEnabled = () => (off === "a" ? "b" : "a");

if (first !== firstEnabled() || value !== first) process.exit();

const isControlled = () => owner !== "control";

const take = (signal: SegmentSignal<Segment>) => {
  const step = afterSegmentSignal(signal);
  asked = step.asked ?? "none";
  if (step.held === undefined || step.held === null) return;
  if (owner === "control" || (owner === "takingApp" && asked !== "none")) value = step.held;
};

export const press = (to: Segment) => {
  if (off === to || value === to) return;
  const before = value;
  take({ name: "press", to, readOnly });
  if (asked !== (readOnly ? "none" : to)) throw new Error("aPressAsksForItsSegmentUnlessReadOnly");
  const isTaken = !readOnly && owner !== "refusingApp";
  if (value !== (isTaken ? to : before)) throw new Error("onlyAValueThatIsTakenShows");
};

export const reset = () => {
  const before = value;
  take({ name: "reset", first, controlled: isControlled() });
  if (asked !== "none") throw new Error("aResetTellsTheAppNothing");
  if (value !== (isControlled() ? before : first)) {
    throw new Error("aResetBringsBackTheFirstValueUnlessTheAppHoldsIt");
  }
};

export const appWrites = (next: Value) => {
  if (!isControlled() || value === next) return;
  value = next;
  asked = "none";
};

export const switchReadOnly = () => {
  readOnly = !readOnly;
  asked = "none";
};

export const switchOff = (next: Segment | "none") => {
  if (off === next) return;
  off = next;
  asked = "none";
};

export const theControlStartsAtTheFirstEnabledSegment = () =>
  firstSegment(segments()) === firstEnabled();

export const aDisabledSegmentIsNeverAskedFor = () => asked === "none" || asked !== off;

export const aReadOnlyControlAsksForNothing = () => !readOnly || asked === "none";

export const onlyAPressOrAResetMovesTheValueOfTheControl = TLA.always(
  (before: { value: Value }) =>
    owner !== "control" || value === before.value || value === asked || value === first,
);
