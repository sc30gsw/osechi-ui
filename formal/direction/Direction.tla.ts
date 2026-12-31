import { TLA } from "tla";
import {
  directionRead,
  otherDirection,
  writesThePage,
} from "#/packages/core/src/direction-states.ts";

type Held = "ltr" | "rtl";
type Page = Held | "none" | "auto";

let page!: Page;
let held!: Held;
let detects!: boolean;
let mounted = false;
let waiting = false;
let switched = false;

const observes = () => mounted && detects;

const isDirection = () => page === "ltr" || page === "rtl";

const given = () => (page === "none" ? null : page);

const read = () => {
  const before = held;
  held = directionRead(held, given());
  if (isDirection() && held !== page) throw new Error("aReadTakesTheDirectionOfThePage");
  if (!isDirection() && held !== before) {
    throw new Error("aValueThatIsNoDirectionLeavesTheHeldOne");
  }
};

const control = (direction: Held) => {
  const writes = writesThePage(given(), direction);
  if (writes !== (page !== direction)) throw new Error("aControlWritesOnlyAChange");
  held = direction;
  if (!writes) return;
  page = direction;
  waiting = waiting || observes();
};

export const mount = () => {
  if (mounted) return;
  mounted = true;
  if (detects) read();
};

export const write = (value: Page) => {
  if (page === value) return;
  page = value;
  waiting = waiting || observes();
};

export const look = () => {
  if (!waiting) return;
  waiting = false;
  read();
};
TLA.fair(look);

export const set = (direction: Held) => {
  if (!mounted) return;
  control(direction);
};

export const toggle = () => {
  if (!mounted) return;
  const before = held;
  control(otherDirection(held));
  if (held === before) throw new Error("aToggleGivesTheOtherDirection");
};

export const detectOn = () => {
  if (!mounted || detects) return;
  detects = true;
  switched = true;
};

export const detectOff = () => {
  if (!mounted || !detects) return;
  detects = false;
  switched = true;
  waiting = false;
};

export const onlyAProviderThatObservesWaits = () => !waiting || observes();

export const aProviderThatAlwaysDetectsHoldsThePagesDirection = () =>
  !observes() || switched || waiting || !isDirection() || held === page;

type Before = { held: Held; detects: boolean; mounted: boolean };

export const aProviderThatDoesNotDetectChangesOnlyByItsControls = TLA.always(
  (before: Before) =>
    before.detects ||
    held === before.held ||
    (before.mounted && detects === before.detects && page === held),
);

const nothingWaits = () => !waiting;

export const aWaitingLookAlwaysComes = TLA.leadsTo(() => !nothingWaits(), nothingWaits);
