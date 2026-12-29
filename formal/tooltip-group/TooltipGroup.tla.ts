import {
  groupAfterClose,
  groupAfterOpen,
  groupAfterRest,
  groupAfterWait,
  type TooltipGroupState,
} from "#/packages/core/src/tooltip-group-states.ts";
import {
  type TooltipAsk,
  tooltipAfter,
  tooltipEvents,
  type TooltipSettings,
  type TooltipState,
} from "#/packages/core/src/tooltip-states.ts";

type Member = "first" | "second" | "third";
type Wait = "nothing" | "open" | "close";

const members: readonly Member[] = ["first", "second", "third"];

let opened: { first: boolean; second: boolean; third: boolean } = {
  first: false,
  second: false,
  third: false,
};
let waits: { first: Wait; second: Wait; third: Wait } = {
  first: "nothing",
  second: "nothing",
  third: "nothing",
};
let over: Member | "none" = "none";
let current: Member | "none" = "none";
let warm = false;
let openDelays!: boolean;
let closeDelays!: boolean;

const groupNow = (): TooltipGroupState<Member> =>
  members
    .filter((member) => waits[member] === "open")
    .reduce<TooltipGroupState<Member>>(groupAfterWait, {
      current: current === "none" ? undefined : current,
      waiting: [],
      warm,
    });

const settingsNow = (): TooltipSettings => ({
  controlled: false,
  disabled: false,
  ...tooltipEvents({}),
  openDelays: openDelays && !warm,
  closeDelays,
  closeOnEscape: true,
  closeOnClickOutside: true,
});

const stateOf = (member: Member): TooltipState => {
  const wait = waits[member];
  return {
    opened: opened[member],
    waits: wait === "nothing" ? undefined : wait,
    dismissed: false,
  };
};

const hold = (member: Member, state: TooltipState) => {
  opened = { ...opened, [member]: state.opened };
  waits = { ...waits, [member]: state.waits === undefined ? "nothing" : state.waits };
};

const groupAfter = (member: Member, next: TooltipState, afterItsDelay: boolean) => {
  const group = groupNow();
  if (next.opened) return groupAfterOpen(group, member, afterItsDelay);
  return { group: next.waits === undefined ? groupAfterClose(group, member) : group, closes: [] };
};

const ask = (member: Member, asked: TooltipAsk) => {
  const settings = settingsNow();
  const next = tooltipAfter(asked, stateOf(member), settings);
  const { group, closes } = groupAfter(member, next, asked === "delay-ends");
  hold(member, next);
  for (const other of closes) hold(other, tooltipAfter("group-moves-on", stateOf(other), settings));
  current = group.current === undefined ? "none" : group.current;
  warm = group.warm;
};

const showsAlone = (member: Member) =>
  members.every((each) => opened[each] === (each === member) && waits[each] === "nothing");

export const pointerEnters = (member: Member) => {
  if (over !== "none") return;
  const waitsFirst = !opened[member] && openDelays && !warm;
  over = member;
  ask(member, "pointer-enters");
  if (waitsFirst ? opened[member] || waits[member] !== "open" : !showsAlone(member)) {
    throw new Error("aWarmGroupOpensAtOnceAndAColdOneWaits");
  }
};

export const pointerLeaves = (member: Member) => {
  if (over !== member) return;
  const waitsFirst = opened[member] && closeDelays;
  over = "none";
  ask(member, "pointer-leaves");
  if (opened[member] !== waitsFirst || waits[member] !== (waitsFirst ? "close" : "nothing")) {
    throw new Error("aMemberThePointerLeftClosesAfterItsDelay");
  }
};

export const focusShows = (member: Member) => {
  ask(member, "focus-arrives");
  if (!showsAlone(member)) throw new Error("theFocusShowsItsMemberAtOnce");
};

export const escape = (member: Member) => {
  if (!opened[member]) return;
  ask(member, "escape");
  if (opened[member] || waits[member] !== "nothing") throw new Error("escapeClosesTheMember");
};

const hasNoWait = (member: Member) => waits[member] === "nothing";

export const delayEnds = (member: Member) => {
  if (hasNoWait(member)) return;
  const opens = waits[member] === "open";
  ask(member, "delay-ends");
  if (opened[member] !== opens || !hasNoWait(member)) {
    throw new Error("aDelayEndsInWhatItWaitedFor");
  }
};

/** @fair */
export const groupRests = () => {
  if (!warm || current !== "none") return;
  warm = groupAfterRest(groupNow()).warm;
  if (warm !== false) throw new Error("aGroupThatRestedIsCold");
};

export const atMostOneIsOpen = () => members.filter((member) => opened[member]).length <= 1;

export const theGroupKnowsWhatIsOpen = () =>
  members.every((member) => opened[member] === (current === member));

export const itIsWarmWhileOneIsOpen = () => current === "none" || warm;

export const aMemberThatWaitsToOpenIsUnderThePointer = () =>
  members.every((member) => waits[member] !== "open" || over === member);

export const aMemberWaitsToOpenOnlyWhileNoneIsOpen = () =>
  current === "none" || members.every((member) => waits[member] !== "open");

export const aMemberWaitsToCloseOnlyWhileItIsOpen = () =>
  members.every((member) => waits[member] !== "close" || opened[member]);

type Before = { warm: boolean; opened: Record<Member, boolean> };

/** @always */
export const onlyACloseOrAnOpenWarmsTheGroup = (before: Before) =>
  before.warm || !warm || current !== "none" || members.some((member) => before.opened[member]);

/** @always */
export const aCloseLeavesTheGroupWarm = (before: Before) =>
  warm || !members.some((member) => before.opened[member]);

const theGroupIsColdOrOpen = () => !warm || current !== "none";

/** @leadsTo theGroupIsColdOrOpen */
export const theGroupCools = () => !theGroupIsColdOrOpen();
