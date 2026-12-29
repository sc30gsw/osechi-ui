import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";
import { reachesTheApp, requestOfAKeyThatStays } from "#/packages/core/src/tabs-request.ts";
import {
  afterClick,
  afterKey,
  isAcross,
  isEnabled,
  isPress,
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
  const inPanel = booleanIn(vars.inPanel, where);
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

export function controlledTabsSuccessors(vars: Vars): Successor[] {
  const where = "ControlledTabs";
  const list: RovingList = {
    size: numberIn(vars.size, where),
    disabled: new Set(),
    vertical: false,
    rightToLeft: false,
    loop: booleanIn(vars.loop, where),
    selectsOnMove: true,
    deselects: booleanIn(vars.deselects, where),
  };
  const value = indexOrNoneIn(vars.value, where);
  const focused = indexOrNoneIn(vars.focused, where);
  const refused = indexOrNoneIn(vars.refused, where);
  const follows = booleanIn(vars.follows, where);
  if (vars.asked !== undefined) {
    const asked = indexOrNoneIn(vars.asked, where);
    const taken = follows ? { value: asked } : { value };
    return [{ label: "appHearsTheRequest", to: { ...vars, ...taken, asked: undefined } }];
  }
  const ask = (request: number | null) =>
    request !== value && reachesTheApp(request, list.deselects) ? request : undefined;
  const press = (tab: number) => (tab === refused ? undefined : ask(tab));
  const clicks = tabsOf(list).map((tab) => ({
    label: `click_${tab}`,
    to: { ...vars, focused: tab, asked: press(tab) },
  }));
  const keySteps = keys.flatMap((key): Successor[] => {
    if (focused === null) return [];
    if (isPress(key)) return [{ label: `press_${key}`, to: { ...vars, asked: press(focused) } }];
    const to = afterKey(list, { selected: value, focused }, key).focused;
    if (to === null || isAcross(list, key)) return [];
    const request = to === focused ? requestOfAKeyThatStays(to, value, key, list.deselects) : to;
    return [{ label: `press_${key}`, to: { ...vars, focused: to, asked: ask(request) } }];
  });
  const selectsNone =
    follows && value !== null
      ? [{ label: "appSelectsNone", to: { ...vars, value: null, focused: null } }]
      : [];
  const agent = [null, ...tabsOf(list)].map((request) => ({
    label: `agent_${request ?? "none"}`,
    to: { ...vars, asked: ask(request) },
  }));
  return [...clicks, ...keySteps, ...selectsNone, ...agent];
}

export function stepOverSuccessors(vars: Vars): Successor[] {
  const where = "StepOver";
  if (vars.stepped !== null) return [{ label: "done", to: vars }];
  const size = numberIn(vars.size, where);
  const disabled = numbersIn(vars.disabled, where);
  const from = numberIn(vars.from, where);
  const stepped = stepPastDisabled(
    Array.from({ length: size }, (_, index) => disabled.includes(index)),
    from,
    stringIn(vars.key, where),
    {
      vertical: booleanIn(vars.vertical, where),
      rightToLeft: booleanIn(vars.rightToLeft, where),
      loop: booleanIn(vars.loop, where),
    },
    "exceptPlainMoves",
  );
  return [
    {
      label: "pressTheKey",
      to: { ...vars, stepped: stepped.handled ? { ...stepped } : { handled: false } },
    },
  ];
}
