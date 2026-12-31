import { TLA } from "tla";
import { holdsTab, takesFirstFocus } from "#/packages/primitives/src/internal-focus-decisions.ts";

type Trap = "outer" | "inner" | "beside";
type Place = Trap | "outside" | "body";

const traps: readonly Trap[] = ["outer", "inner", "beside"];

let on = new Set<Trap>();
let focus: Place = "body";
let tabHeldBy: "none" | "browser" | Trap = "none";

const trapsAround = (place: Place): Trap[] => {
  if (place === "outer") return ["outer"];
  if (place === "inner") return ["outer", "inner"];
  return place === "beside" ? ["beside"] : [];
};

const isInside = (trap: Trap, place: Place) => trapsAround(place).includes(trap);

const turnOnAt = (trap: Trap, place: Place) => {
  const takes = takesFirstFocus(focus, place, (at) => isInside(trap, at));
  if (takes !== (place === focus || !isInside(trap, place))) {
    throw new Error("focusThatMovedInsideATrapAsItTurnsOnStays");
  }
  on = new Set(traps.filter((each) => each === trap || on.has(each)));
  focus = takes ? trap : place;
  tabHeldBy = "none";
};

export const turnOn = (trap: Trap) => {
  if (on.has(trap)) return;
  turnOnAt(trap, focus);
};

type NestedTrap = "outer" | "inner";
type NearPlace = NestedTrap | "outside";

const isModelledMove = (trap: NestedTrap, place: NearPlace) =>
  trap === "outer" ? place !== "outer" : place === "outer";

export const turnOnAsFocusMoves = (trap: NestedTrap, place: NearPlace) => {
  if (on.has(trap) || place === focus || !isModelledMove(trap, place)) return;
  turnOnAt(trap, place);
};

export const turnOff = (trap: Trap) => {
  if (!on.has(trap)) return;
  on = new Set(traps.filter((each) => each !== trap && on.has(each)));
  tabHeldBy = "none";
};

export const moveTo = (place: Trap | "outside") => {
  if (place === focus) return;
  focus = place;
  tabHeldBy = "none";
};

export const focusedElementGoes = () => {
  if (focus === "body") return;
  focus = "body";
  tabHeldBy = "none";
};

export const pressTab = () => {
  if (tabHeldBy !== "none") return;
  const around = trapsAround(focus).filter((trap) => on.has(trap));
  const holders = traps.filter((trap) => holdsTab(trap, around));
  if (holders.length > 1) throw new Error("oneTrapAtMostHoldsTab");
  tabHeldBy = holders.at(0) ?? "browser";
};

const isTrap = (holder: typeof tabHeldBy): holder is Trap =>
  holder !== "none" && holder !== "browser";

export const onlyATrapThatIsOnHoldsTab = () => !isTrap(tabHeldBy) || on.has(tabHeldBy);

export const onlyATrapWithFocusInsideHoldsTab = () =>
  !isTrap(tabHeldBy) || isInside(tabHeldBy, focus);

export const anInnerTrapHoldsTabBeforeTheOneAroundIt = () =>
  tabHeldBy !== "outer" || focus !== "inner" || !on.has("inner");

export const theBrowserMovesFocusOnlyWhenNoTrapHoldsIt = () =>
  tabHeldBy !== "browser" || trapsAround(focus).every((trap) => !on.has(trap));

type Before = { on: Set<Trap> };

export const aTrapThatTurnsOnEndsWithFocusInside = TLA.always((before: Before) =>
  [...on].every((trap) => before.on.has(trap) || isInside(trap, focus)),
);
