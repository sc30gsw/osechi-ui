import {
  afterKey,
  isAcross,
  isEnabled,
  type Key,
  type RovingList,
} from "#/formal/tabs/roving-list.ts";
import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";

type Move = Exclude<Key, "Enter" | "Space">;
type Tab = 0 | 1 | 2 | 3;

const tabs = [0, 1, 2, 3] as const;

let size!: 2 | 3 | 4;
let disabled!: [boolean, boolean, boolean, boolean];
let vertical!: boolean;
let rightToLeft!: boolean;
let loop!: boolean;
let from!: Tab;
let key!: Move;
let pressed = false;
let handled = false;
let to = -1;

const isInTheList = (tab: Tab) => tab < size;

const isAList = () =>
  isInTheList(from) &&
  tabs.every((tab) => isInTheList(tab) || !disabled[tab]) &&
  tabs.some((tab) => isInTheList(tab) && !disabled[tab]);

if (!isAList()) process.exit();

const list = (): RovingList => ({
  size,
  disabled: [disabled[0], disabled[1], disabled[2], disabled[3]],
  vertical,
  rightToLeft,
  loop,
  selectsOnMove: true,
  deselects: false,
});

const forwardKey = (): Move => {
  if (vertical) return "ArrowDown";
  return rightToLeft ? "ArrowLeft" : "ArrowRight";
};

const sdkMoveIndex = (): number => {
  if (key === "Home") return 0;
  if (key === "End") return size - 1;
  if (isAcross(list(), key)) return from;
  const next = from + (key === forwardKey() ? 1 : -1);
  return loop ? (next + size) % size : Math.min(Math.max(next, 0), size - 1);
};

export const pressTheKey = () => {
  if (pressed) return;
  pressed = true;
  const step = stepPastDisabled(
    tabs.filter(isInTheList).map((tab) => disabled[tab]),
    from,
    key,
    { vertical, rightToLeft, loop },
    "exceptPlainMoves",
  );
  if (typeof step.handled !== "boolean") throw new Error("theStepSaysWhetherItTookTheKey");
  handled = step.handled;
  to = step.handled ? step.to : -1;
};

export const theKeyMovesFocusWhereTheRovingListSays = () =>
  !pressed ||
  (handled ? to : sdkMoveIndex()) ===
    afterKey(list(), { selected: null, focused: from }, key).focused;

export const theSdkIsLeftOnlyKeysThatMoveToAnEnabledTab = () =>
  !pressed ||
  handled ||
  isAcross(list(), key) ||
  (sdkMoveIndex() !== from && isEnabled(list(), sdkMoveIndex()));

export const everyKeyAcrossTheListIsLeftToThePage = () =>
  !pressed || !handled || !isAcross(list(), key);

export const aPlainMoveIsLeftToTheSdk = () =>
  !pressed ||
  !handled ||
  isAcross(list(), key) ||
  sdkMoveIndex() === from ||
  !isEnabled(list(), sdkMoveIndex());
