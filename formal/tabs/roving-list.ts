type Move = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "Home" | "End";
type Press = "Enter" | "Space";
export type Key = Move | Press;

export const keys: Key[] = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "Enter",
  "Space",
];

export type RovingList = {
  size: number;
  disabled: boolean[];
  vertical: boolean;
  rightToLeft: boolean;
  loop: boolean;
  selectsOnMove: boolean;
  deselects: boolean;
};

export type Selection = { selected: number | null; focused: number | null };

export function isEnabled(list: RovingList, index: number): boolean {
  return index >= 0 && index < list.size && list.disabled[index] !== true;
}

function enabledFrom(list: RovingList, index: number, by: number): number {
  if (index < 0 || index >= list.size) return -1;
  if (isEnabled(list, index)) return index;
  return enabledFrom(list, index + by, by);
}

function firstEnabled(list: RovingList): number {
  return enabledFrom(list, 0, 1);
}

function lastEnabled(list: RovingList): number {
  return enabledFrom(list, list.size - 1, -1);
}

function walk(list: RovingList, from: number, by: number, walked: number): number {
  if (walked >= list.size) return from;
  const reached = from + walked * by;
  const index = list.loop ? (reached + list.size) % list.size : reached;
  if (index < 0 || index >= list.size) return from;
  if (isEnabled(list, index)) return index;
  return walk(list, from, by, walked + 1);
}

function forwardKey(list: RovingList): Move {
  if (list.vertical) return "ArrowDown";
  return list.rightToLeft ? "ArrowLeft" : "ArrowRight";
}

function backwardKey(list: RovingList): Move {
  if (list.vertical) return "ArrowUp";
  return list.rightToLeft ? "ArrowRight" : "ArrowLeft";
}

export function isAcross(list: RovingList, key: Key): boolean {
  return list.vertical
    ? key === "ArrowLeft" || key === "ArrowRight"
    : key === "ArrowUp" || key === "ArrowDown";
}

export function isPress(key: Key): key is Press {
  return key === "Enter" || key === "Space";
}

function destinationOf(list: RovingList, from: number, key: Move): number {
  if (key === "Home") return firstEnabled(list);
  if (key === "End") return lastEnabled(list);
  if (key === forwardKey(list)) return walk(list, from, 1, 1);
  if (key === backwardKey(list)) return walk(list, from, -1, 1);
  return from;
}

export function afterClick(list: RovingList, state: Selection, tab: number): Selection {
  return { selected: list.deselects && state.selected === tab ? null : tab, focused: tab };
}

function requestOfKey(
  list: RovingList,
  selected: number | null,
  from: number,
  to: number,
  key: Move,
): number | null {
  const deselects =
    list.deselects && to === from && selected === from && key !== "Home" && key !== "End";
  return deselects ? null : to;
}

export function afterKey(list: RovingList, state: Selection, key: Key): Selection {
  if (state.focused === null) return state;
  if (isPress(key)) return afterClick(list, state, state.focused);
  const to = destinationOf(list, state.focused, key);
  return {
    selected:
      list.selectsOnMove && !isAcross(list, key)
        ? requestOfKey(list, state.selected, state.focused, to, key)
        : state.selected,
    focused: to,
  };
}

export function tabStopOf(list: RovingList, state: Selection): number {
  return state.focused ?? state.selected ?? firstEnabled(list);
}

export function tabLeavesForThePanel(state: Selection): boolean {
  return state.focused !== null && state.selected !== null;
}

export function shiftTabReturnsTo(list: RovingList, state: Selection): number {
  return tabStopOf(list, { selected: state.selected, focused: null });
}
