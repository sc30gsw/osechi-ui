import {
  groupAfterLeave,
  groupAfterOpen,
  type PopoverGroupState,
} from "#/packages/core/src/popover-group-states.ts";
import { answerTo, isShown } from "#/packages/core/src/popover-states.ts";

type Member = "first" | "second" | "third";
type Keeper = "itself" | "an app that grants" | "an app that refuses";

const members: readonly Member[] = ["first", "second", "third"];

let opened: { first: boolean; second: boolean; third: boolean } = {
  first: false,
  second: false,
  third: false,
};
let disabled: Member | "none" = "none";
let current: Member | "none" = "none";
let othersAreKeptBy!: Keeper;

const keeperOf = (member: Member): Keeper => (member === "first" ? "itself" : othersAreKeptBy);

const isShownNow = (member: Member) => isShown(opened[member], disabled === member);

const hold = (member: Member, isOpened: boolean) => {
  opened = { ...opened, [member]: isOpened };
};

const groupNow = (): PopoverGroupState<Member> => ({
  current: current === "none" ? undefined : current,
});

const take = (group: PopoverGroupState<Member>) => {
  current = group.current === undefined ? "none" : group.current;
};

const leave = (member: Member) => take(groupAfterLeave(groupNow(), member));

const askToClose = (member: Member) => {
  const { asksFor } = answerTo("group-close", opened[member], {
    controlled: keeperOf(member) !== "itself",
    disabled: disabled === member,
    closeOnEscape: true,
    closeOnClickOutside: true,
  });
  if (asksFor !== false) throw new Error("theGroupAsksOnlyAnOpenMember");
  if (keeperOf(member) === "an app that refuses") return;
  hold(member, asksFor);
  leave(member);
};

const join = (member: Member) => {
  const before = current;
  const { group, closes } = groupAfterOpen(groupNow(), member);
  take(group);
  if (closes !== undefined) askToClose(closes);
  if (!isShownNow(member) || current !== member) {
    throw new Error("aMemberThatOpensStaysOpenAndIsCurrent");
  }
  if (before !== "none" && keeperOf(before) !== "an app that refuses" && isShownNow(before)) {
    throw new Error("theMemberThatWasOpenCloses");
  }
};

export const opens = (member: Member) => {
  if (opened[member] || disabled === member) return;
  hold(member, true);
  join(member);
};

export const closes = (member: Member) => {
  if (!isShownNow(member)) return;
  const before = current;
  hold(member, false);
  leave(member);
  if (current !== (before === member ? "none" : before)) {
    throw new Error("onlyTheCurrentMemberLeavesTheGroupWithNone");
  }
};

export const appDisables = (member: Member) => {
  if (disabled !== "none") return;
  const wasShown = isShownNow(member);
  disabled = member;
  if (wasShown) leave(member);
};

export const appEnables = () => {
  if (disabled === "none") return;
  const member = disabled;
  disabled = "none";
  if (isShownNow(member)) join(member);
};

export const theCurrentMemberIsShown = () => current === "none" || isShownNow(current);

export const aMemberThatKeepsItsOwnStateIsShownOnlyWhileCurrent = () =>
  members.every(
    (member) => keeperOf(member) !== "itself" || !isShownNow(member) || current === member,
  );

export const atMostOneThatKeepsItsOwnStateIsShown = () =>
  members.filter((member) => keeperOf(member) === "itself" && isShownNow(member)).length <= 1;

export const onlyARefusalLeavesTwoShown = () =>
  othersAreKeptBy === "an app that refuses" || members.filter(isShownNow).length <= 1;
