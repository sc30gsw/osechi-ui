import { swipeEnd, swipeMoved, swipeStart } from "#/packages/core/src/drawer-states.ts";

type Point = "half" | "full";
type Travel = -4 | 0 | 1 | 4;
type Speed = "still" | "closing" | "opening";

const size = 8;
const unit = 100;
const movedAt = 1000;
const threshold = 0.25;
const rests = { half: 4, full: 0 } as const;
const speeds = { still: 0, closing: 2, opening: -2 } as const;

let snaps!: boolean;
let refuses!: boolean;
let opened = false;
let snap!: Point;
let finger: "up" | "held" | "dragging" = "up";
let from = 0;
let offset!: 0 | 4;
let said: "nothing" | "close" | Point = "nothing";

const firstPoint = (): Point => (snaps ? "half" : "full");

if (snap !== firstPoint() || offset !== rests[snap]) process.exit();

const rest = () => rests[snap];

const lowest = () => rests[firstPoint()];

const moveTo = (place: number) => {
  offset = place as typeof offset;
};

const letGo = () => {
  finger = "up";
  from = 0;
};

const saysNothing = () => {
  if (said !== "nothing") throw new Error("onlyAReleasedDragSpeaks");
};

const asksForNothing = () => {
  saysNothing();
  if (offset !== rest()) throw new Error("aGestureGivenUpAsksForNothing");
};

const staysAt = (place: number, rule: string) => {
  if (offset !== place) throw new Error(rule);
};

const giveUp = () => {
  letGo();
  moveTo(rest());
  said = "nothing";
  asksForNothing();
};

export const open = () => {
  if (opened) return;
  opened = true;
  snap = firstPoint();
  moveTo(rest());
  said = "nothing";
  saysNothing();
  if (snap !== firstPoint()) throw new Error("everyOpeningStartsAtTheDefault");
};

export const appCloses = () => {
  if (!opened) return;
  const had = offset;
  opened = false;
  letGo();
  said = "nothing";
  saysNothing();
  staysAt(had, "aDrawerLeavesFromWhereItWasLetGo");
};

export const appMovesTo = (point: Point) => {
  if (!opened || !snaps || point === snap) return;
  const had = { finger, offset, from };
  snap = point;
  said = "nothing";
  if (finger !== "dragging") moveTo(rest());
  saysNothing();
  if (had.finger === "dragging" && (offset !== had.offset || from !== had.from)) {
    throw new Error("anAppThatMovesADraggedDrawerLeavesItUnderTheFinger");
  }
};

export const press = () => {
  if (!opened || finger !== "up") return;
  const had = offset;
  finger = "held";
  said = "nothing";
  saysNothing();
  staysAt(had, "aPressAloneMovesNothing");
};

export const pressHandle = () => {
  if (!opened || finger !== "up") return;
  const had = offset;
  finger = "dragging";
  from = rest();
  said = "nothing";
  saysNothing();
  staysAt(had, "aPressAloneMovesNothing");
};

export const pressOnAGestureOfItsOwn = () => {
  if (!opened || finger !== "up") return;
  said = "nothing";
  saysNothing();
};

export const move = (travel: Travel) => {
  if (finger === "up") return;
  said = "nothing";
  const toward = travel * unit;
  if (finger === "held") {
    const started = swipeStart(toward, 0, rest() > 0);
    if (started !== (travel > 0 || (travel < 0 && rest() > 0) ? "starts" : "waits")) {
      throw new Error("aFingerPullsOnlyWhereTheDrawerCanGo");
    }
    if (started !== "starts") {
      saysNothing();
      return;
    }
    finger = "dragging";
    from = rest();
  }
  const pressed = { offset: from * unit, at: 0, speed: 0 };
  moveTo(swipeMoved(pressed, from * unit, toward, movedAt).offset / unit);
  saysNothing();
  if (offset !== Math.max(0, from + travel)) throw new Error("aDragFollowsTheFinger");
};

export const moveAcross = () => {
  if (finger !== "held") return;
  if (swipeStart(0, unit, rest() > 0) !== "gives-up") {
    throw new Error("aMoveAlongTheSideGivesThePullUp");
  }
  finger = "up";
  said = "nothing";
  asksForNothing();
};

const canFlick = (speed: Speed) => speed !== "closing" || finger === "held" || offset > 0;

const aimedAt = (speed: Speed) => offset + (snaps ? speeds[speed] : 0);

const mustClose = (speed: Speed) => {
  const past = aimedAt(speed) - lowest();
  if (speed === "closing") return past > 0;
  const aQuarter = (size - lowest()) / 4;
  return snaps ? past > aQuarter : past >= aQuarter;
};

const nearestPoint = (speed: Speed): Point =>
  snaps && 2 * aimedAt(speed) >= rests.half ? "half" : "full";

const endsWhereItIsAimed = (ended: ReturnType<typeof swipeEnd>, speed: Speed) => {
  if (ended.closes && !mustClose(speed)) throw new Error("aDrawerClosesOnlyPastAQuarter");
  if (!ended.closes && mustClose(speed)) {
    throw new Error(
      speed === "closing" ? "aFlickTowardClosingCloses" : "aDrawerPulledPastAQuarterCloses",
    );
  }
  if (!ended.closes && ended.rest !== rests[nearestPoint(speed)] * unit) {
    throw new Error("aDrawerThatStaysGoesToTheNearestPoint");
  }
};

const settle = (ended: ReturnType<typeof swipeEnd>) => {
  const had = { snap, offset };
  if (ended.closes) {
    opened = refuses;
    said = "close";
    if (refuses) moveTo(rest());
    if (refuses && (!opened || snap !== had.snap || offset !== rests[had.snap])) {
      throw new Error("aDrawerThatTheAppKeepsOpenGoesBack");
    }
    if (!opened) staysAt(had.offset, "aDrawerLeavesFromWhereItWasLetGo");
    return;
  }
  snap = ended.snapPoint === 0.5 ? "half" : "full";
  moveTo(ended.rest / unit);
  said = snap === had.snap ? "nothing" : snap;
};

export const release = (speed: Speed) => {
  if (finger === "up" || !canFlick(speed)) return;
  if (finger === "held") {
    letGo();
    said = "nothing";
    asksForNothing();
    return;
  }
  const last = { offset: offset * unit, at: movedAt, speed: speeds[speed] };
  const snapPoints = snaps ? [1, 0.5] : undefined;
  const ended = swipeEnd(last, movedAt, { size: size * unit, threshold, snapPoints });
  endsWhereItIsAimed(ended, speed);
  letGo();
  settle(ended);
};

export const browserTakesThePointer = () => {
  if (finger !== "up") giveUp();
};

export const swipeIsTurnedOff = () => {
  if (finger !== "up") giveUp();
};

export const aSnapPointIsOneTheDrawerHas = () => snaps || snap === "full";

export const aDragStaysOnTheDrawer = () => offset >= 0 && offset <= size;

export const onlyADragHasAStart = () => finger === "dragging" || from === 0;

export const aDrawerAtRestIsAtItsSnapPoint = () =>
  !opened || finger === "dragging" || offset === rest();

export const aClosedDrawerHoldsNoFinger = () => opened || finger === "up";

export const aSnapPointToldIsTheOneItRestsAt = () =>
  said === "nothing" || said === "close" || (snap === said && opened);
