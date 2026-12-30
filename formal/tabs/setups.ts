import {
  type ControlledSetup,
  tabNamesOf,
  type TabsSetup,
} from "#/apps/playground/src/sections/tabs-setups.ts";
import type { RovingList } from "#/formal/tabs/roving-list.ts";
import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const noTab = -1;
const modelledTabs = 4;
export const nothingAsked = -2;

export function indexIn(names: readonly string[], name: string | null): number | null {
  if (name === null) return null;
  const index = names.indexOf(name);
  if (index === -1) throw new Error(`${name} is no tab of ${names.join(", ")}.`);
  return index;
}

function placeIn(names: readonly string[], name: string | null): number {
  return indexIn(names, name) ?? noTab;
}

export function rovingListOf(setup: TabsSetup): RovingList {
  return {
    size: setup.tabs.length,
    disabled: Array.from(
      { length: modelledTabs },
      (_, index) => setup.tabs[index]?.disabled === true,
    ),
    vertical: setup.orientation === "vertical",
    rightToLeft: setup.direction === "rtl",
    loop: setup.loop,
    selectsOnMove: setup.selectsOnArrow,
    deselects: setup.deselects,
  };
}

export function stepOverConfigOf(setup: TabsSetup): Record<string, TlaValue> {
  const { size, disabled, vertical, rightToLeft, loop } = rovingListOf(setup);
  return { size, disabled, vertical, rightToLeft, loop };
}

export function rovingStartOf(setup: TabsSetup): Record<string, TlaValue> {
  return {
    ...rovingListOf(setup),
    selected: placeIn(
      setup.tabs.map(({ name }) => name),
      setup.initial,
    ),
    focused: noTab,
    inPanel: false,
    last: "none",
  };
}

function controlledConfigOf(setup: ControlledSetup): Record<string, TlaValue> {
  const names = tabNamesOf(setup.list);
  return {
    size: names.length,
    loop: true,
    follows: setup.follows,
    refused: placeIn(names, setup.refused),
    deselects: false,
  };
}

export function controlledStartOf(setup: ControlledSetup): Record<string, TlaValue> {
  return {
    ...controlledConfigOf(setup),
    value: placeIn(tabNamesOf(setup.list), setup.value),
    focused: noTab,
    asked: nothingAsked,
  };
}

export function named(names: readonly string[], index: number | null): string | null {
  if (index === null) return null;
  const name = names[index];
  if (name === undefined) throw new Error(`${index} is no tab of ${names.join(", ")}.`);
  return name;
}
