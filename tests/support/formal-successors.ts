import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";
import {
  afterClick,
  afterKey,
  isEnabled,
  keys,
  type RovingList,
  type Selection,
  shiftTabReturnsTo,
  tabLeavesForThePanel,
} from "#/formal/tabs/roving-list.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  indexOrNoneIn,
  numberIn,
  numbersIn,
  stringIn,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const tabsOf = ({ size }: RovingList) => Array.from({ length: size }, (_, index) => index);

export function rovingSuccessors(vars: Vars): Successor[] {
  const where = "RovingList";
  const disabled = numbersIn(vars.disabled, where);
  const list: RovingList = {
    size: numberIn(vars.size, where),
    disabled: new Set(disabled),
    vertical: booleanIn(vars.vertical, where),
    rightToLeft: booleanIn(vars.rightToLeft, where),
    loop: booleanIn(vars.loop, where),
    selectsOnMove: booleanIn(vars.selectsOnMove, where),
    deselects: booleanIn(vars.deselects, where),
  };
  const before: Selection = {
    selected: indexOrNoneIn(vars.selected, where),
    focused: indexOrNoneIn(vars.focused, where),
  };
  const become = (label: string, next: Selection, last: string): Successor => ({
    label,
    to: { ...vars, selected: next.selected, focused: next.focused, inPanel: false, last },
  });
  const inPanel = vars.inPanel === true;
  return [
    ...tabsOf(list).flatMap((tab) =>
      isEnabled(list, tab) ? [become(`click_${tab}`, afterClick(list, before, tab), "click")] : [],
    ),
    ...tabsOf(list).flatMap((tab): Successor[] =>
      list.disabled.has(tab)
        ? [{ label: `clickDisabled_${tab}`, to: { ...vars, last: "clickDisabled" } }]
        : [],
    ),
    ...(before.focused === null
      ? []
      : keys.map((key) => become(`press_${key}`, afterKey(list, before, key), key))),
    ...(before.focused === null
      ? []
      : [
          {
            label: "pressTab",
            to: { ...vars, focused: null, inPanel: tabLeavesForThePanel(before), last: "Tab" },
          },
        ]),
    ...(inPanel
      ? [
          {
            label: "pressShiftTab",
            to: {
              ...vars,
              focused: shiftTabReturnsTo(list, before),
              inPanel: false,
              last: "Shift+Tab",
            },
          },
        ]
      : []),
  ];
}

export function stepOverSuccessors(vars: Vars): Successor[] {
  const where = "StepOver";
  if (vars.stepped !== null) return [{ label: "done", to: vars }];
  const size = numberIn(vars.size, where);
  const disabled = numbersIn(vars.disabled, where);
  const stepped = stepPastDisabled(
    Array.from({ length: size }, (_, index) => disabled.includes(index)),
    numberIn(vars.from, where),
    stringIn(vars.key, where),
    {
      vertical: booleanIn(vars.vertical, where),
      rightToLeft: booleanIn(vars.rightToLeft, where),
      loop: booleanIn(vars.loop, where),
    },
  );
  return [{ label: "pressTheKey", to: { ...vars, stepped: { ...stepped } } }];
}
