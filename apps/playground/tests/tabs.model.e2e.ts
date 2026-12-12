import type { Page } from "playwright";
import { afterEach, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { type Key, keys, type RovingList, tabStopOf } from "../../../formal/tabs/roving-list.ts";
import {
  controlledStartOf,
  indexIn,
  named,
  rovingListOf,
  rovingStartOf,
} from "../../../formal/tabs/setups.ts";
import { checkedGraph } from "../../../scripts/formal/tlc.ts";
import {
  actionLabel,
  initialStateWhere,
  parseAction,
} from "../../../scripts/formal/state-graph.ts";
import { stepTable } from "../../../scripts/formal/step-table.ts";
import {
  booleanIn,
  indexOrNoneIn,
  type TlaValue,
  varsMatch,
} from "../../../scripts/formal/tla-value.ts";
import { pressKey } from "#/tests/support/press-key.ts";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";
import { manuallyOpenedTest as test } from "#/tests/support/e2e-playground.ts";
import { type GraphReplay, replayGraph } from "#/tests/support/graph-replay.ts";
import {
  clickTab,
  keyDefaultDisagreement,
  type NamedRovingList,
  type ControlledSetup,
  controlled,
  controlledSetupOf,
  held,
  panelOf,
  snapshotOf,
  stateFrom,
  tabNamed,
  tabNamesOf,
  type TabsSetup,
  tabsSetups,
  valueOf,
} from "#/tests/support/tabs.ts";

afterEach(() => {
  expect(
    consoleProblemsSinceLastAsked(),
    "the console errors, warnings and page errors that the pages opened through opened reported during this test, or before it in a hook. Fix their cause, or give opened the message a page must report as reportsToTheConsole.",
  ).toEqual([]);
});

const rovingListModel = "formal/tabs/RovingList.tla";
const controlledTabsModel = "formal/tabs/ControlledTabs.tla";
const appHearsTheRequest = "appHearsTheRequest";

type Seen = { selected: number | null; focused: number | null; inPanel?: boolean };
type Asked = { value: number | null; focused: number | null; stop: number | null };
type StopRule = { stop: (selection: Seen) => number | null; says: string };

const rovingGraph = await checkedGraph(rovingListModel);
const controlledGraph = await checkedGraph(controlledTabsModel);

function tabIn(parameters: readonly TlaValue[]): number {
  const [index] = parameters;
  if (typeof index !== "number") throw new Error(`${JSON.stringify(parameters)} names no tab.`);
  return index;
}

function keyIn(parameters: readonly TlaValue[]): Key {
  const [key] = parameters;
  const found = keys.find((each) => each === key);
  if (found === undefined) throw new Error(`${JSON.stringify(parameters)} names no key.`);
  return found;
}

async function selectionOn(page: Page, list: string, names: string[]): Promise<Seen> {
  const { lists } = await snapshotOf(page, list);
  const { selected, focused, inPanel } = stateFrom(lists, list, names);
  return { selected: indexIn(names, selected), focused: indexIn(names, focused), inPanel };
}

async function stopOn(page: Page, list: string, names: string[]): Promise<number | null> {
  const { lists } = await snapshotOf(page, list);
  const { tabStops } = stateFrom(lists, list, names);
  const [only] = tabStops;
  return tabStops.length === 1 && only !== undefined ? indexIn(names, only) : null;
}

async function listAgrees(
  page: Page,
  list: string,
  names: string[],
  rule: StopRule,
  shown: Partial<Seen>,
) {
  const expected = Object.fromEntries(
    Object.entries(shown).map(([key, value]) => [
      key,
      typeof value === "boolean" ? value : named(names, value ?? null),
    ]),
  );
  await expect
    .poll(
      async () => {
        const { lists } = await snapshotOf(page, list);
        const reading = stateFrom(lists, list, names);
        return Object.fromEntries(
          Object.keys(expected).map((key) => [key, Reflect.get(reading, key)]),
        );
      },
      { timeout: 1_000, intervals: [50] },
    )
    .toEqual(expected);
  const { lists } = await snapshotOf(page, list);
  const reading = stateFrom(lists, list, names);
  const selection = {
    selected: indexIn(names, reading.selected),
    focused: indexIn(names, reading.focused),
  };
  expect(reading.shown, "the panel shown is the selected tab's").toEqual(
    reading.selected === null ? [] : [panelOf(reading.selected)],
  );
  expect(reading.tabStops, rule.says).toEqual([named(names, rule.stop(selection))]);
  expect(
    reading.active,
    "the tabs that carry data-active are the ones whose aria-selected is true",
  ).toEqual(reading.ariaSelected);
}

function rovingStop(roving: RovingList): StopRule {
  return {
    stop: (selection) => tabStopOf(roving, selection),
    says: "the one tab stop is the focused tab, else the selected tab, else the first enabled one",
  };
}

function controlledStop(shown: Partial<Asked>): StopRule {
  return {
    stop: () => shown.stop ?? null,
    says: "the one tab stop is where the model keeps it: the tab a key or a taken request focused, else the app's value, else the first tab",
  };
}

const open = (page: Page, url: string) => opened(page, url, "hydrated");
const noCount = () => Promise.resolve(0);

function clickIn(list: string, names: string[]) {
  return (page: Page, parameters: TlaValue[]) => clickTab(page, list, names[tabIn(parameters)]);
}

function pressIn(list: NamedRovingList) {
  return async (page: Page, parameters: TlaValue[]) => {
    const key = keyIn(parameters);
    expect(keyDefaultDisagreement(list, key, await pressKey(page, key))).toBeUndefined();
  };
}

function keyLabels(focused: number | null): string[] {
  return focused === null ? [] : keys.map((key) => actionLabel("press", [key]));
}

function tabKeyLabels({ focused, inPanel }: Seen): string[] {
  return [
    ...(focused === null ? [] : [actionLabel("pressTab")]),
    ...(inPanel === true ? [actionLabel("pressShiftTab")] : []),
  ];
}

function focusTold(names: string[], focused: number | null | undefined): string {
  return focused === undefined
    ? "focus where the engine puts it"
    : `focus on ${named(names, focused) ?? "no tab"}`;
}

function toldAct(names: string[]) {
  return (label: string) => {
    const { action, parameters } = parseAction(label);
    if (action === "click") return `click ${names[tabIn(parameters)]}`;
    if (action === "clickDisabled") return `click the disabled ${names[tabIn(parameters)]}`;
    if (action === "press") return `press ${keyIn(parameters)}`;
    if (action === "pressTab") return "press Tab";
    if (action === "pressShiftTab") return "press Shift+Tab";
    return "press the app's Select none";
  };
}

function rovingReplay(setup: TabsSetup): GraphReplay<Seen> {
  const names = tabNamesOf(setup.list);
  const roving = rovingListOf(setup);
  const start = initialStateWhere(rovingGraph, rovingListModel, (vars) =>
    varsMatch(vars, rovingStartOf(setup)),
  );
  return {
    name: setup.list,
    table: stepTable(rovingGraph, start, (vars) => ({
      selected: indexOrNoneIn(vars.selected, setup.list),
      focused: indexOrNoneIn(vars.focused, setup.list),
      inPanel: booleanIn(vars.inPanel, setup.list),
    })),
    actions: {
      click: clickIn(setup.list, names),
      clickDisabled: (page, parameters) =>
        tabNamed(page, setup.list, names[tabIn(parameters)]).click({ force: true }),
      press: pressIn({ name: setup.list, names, list: roving }),
      pressTab: (page) => page.keyboard.press("Tab"),
      pressShiftTab: (page) => page.keyboard.press("Shift+Tab"),
    },
    alsoFrom: (state) => [
      ...setup.tabs.map(({ disabled }, index) =>
        actionLabel(disabled ? "clickDisabled" : "click", [index]),
      ),
      ...keyLabels(state.focused),
      ...tabKeyLabels(state),
    ],
    shown: (label, to) =>
      parseAction(label).action === "clickDisabled" ? { selected: to.selected } : to,
    reset: open,
    read: (page) => selectionOn(page, setup.list, names),
    agrees: (page, shown) => listAgrees(page, setup.list, names, rovingStop(roving), shown),
    count: noCount,
    countedPerInternalStep: 0,
    told: ({ selected, focused, inPanel }) =>
      `with ${named(names, selected ?? null) ?? "no tab"} selected and ${inPanel === true ? "focus on its panel" : focusTold(names, focused)}`,
    toldAct: toldAct(names),
  };
}

type AppReading = {
  value: (page: Page, names: string[]) => Promise<number | null>;
  count: (page: Page) => Promise<number>;
  countedPerInternalStep: 0 | 1;
};

function controlledReplay(setup: ControlledSetup, app: AppReading): GraphReplay<Asked> {
  const names = tabNamesOf(setup.list);
  const roving: RovingList = {
    size: names.length,
    disabled: new Set(),
    vertical: false,
    rightToLeft: false,
    loop: true,
    selectsOnMove: true,
    deselects: false,
  };
  const refusedClick =
    setup.refused === null ? undefined : actionLabel("click", [indexIn(names, setup.refused)]);
  const start = initialStateWhere(controlledGraph, controlledTabsModel, (vars) =>
    varsMatch(vars, controlledStartOf(setup)),
  );
  return {
    name: setup.list,
    table: stepTable(
      controlledGraph,
      start,
      (vars) => ({
        value: indexOrNoneIn(vars.value, setup.list),
        focused: indexOrNoneIn(vars.focused, setup.list),
        stop: indexOrNoneIn(vars.stop, setup.list),
      }),
      [appHearsTheRequest],
    ),
    actions: {
      click: clickIn(setup.list, names),
      press: pressIn({ name: setup.list, names, list: roving }),
      appSelectsNone: (page) => page.getByRole("button", { name: "Select none" }).click(),
    },
    alsoFrom: ({ focused }) => [
      ...names.map((_, index) => actionLabel("click", [index])),
      ...keyLabels(focused),
    ],
    shown: (label, to) => (label === refusedClick ? { value: to.value, stop: to.stop } : to),
    reset: open,
    read: async (page) => ({
      value: await app.value(page, names),
      focused: (await selectionOn(page, setup.list, names)).focused,
      stop: await stopOn(page, setup.list, names),
    }),
    agrees: async (page, shown) => {
      await expect
        .poll(() => app.value(page, names), { timeout: 1_000, intervals: [50] })
        .toEqual(shown.value);
      await listAgrees(page, setup.list, names, controlledStop(shown), {
        selected: shown.value,
        ...(shown.focused === undefined ? {} : { focused: shown.focused }),
      });
    },
    count: app.count,
    countedPerInternalStep: app.countedPerInternalStep,
    told: ({ value, focused, stop }) =>
      `with the app's value ${named(names, value ?? null) ?? "none"}, ${focusTold(names, focused)}${stop === undefined ? "" : ` and the tab stop on ${named(names, stop) ?? "no tab"}`}`,
    toldAct: toldAct(names),
  };
}

const controlledReplays = [
  controlledReplay(controlledSetupOf(controlled), {
    value: async (page, names) => {
      const text = await page.getByRole("status", { name: "Controlled value" }).textContent();
      return indexIn(names, names.find((name) => valueOf(name) === text) ?? null);
    },
    count: noCount,
    countedPerInternalStep: 0,
  }),
  controlledReplay(controlledSetupOf(held), {
    value: async (page, names) => (await selectionOn(page, held, names)).selected,
    count: async (page) =>
      Number(await page.getByRole("status", { name: "Held requests" }).textContent()),
    countedPerInternalStep: 1,
  }),
];

describe(
  "the models of Tabs, replayed on the playground",
  { tags: ["rule:drive-generated-check-replay", "rule:restated-model-tabs-tied"] },
  () => {
    for (const replay of tabsSetups.map(rovingReplay)) replayGraph(replay, test);
    for (const replay of controlledReplays) replayGraph(replay, test);
  },
);
