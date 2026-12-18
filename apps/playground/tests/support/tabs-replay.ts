import { realpathSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { expect } from "e2e";
import { type Key, keys, type RovingList, tabStopOf } from "../../../../formal/tabs/roving-list.ts";
import {
  controlledStartOf,
  indexIn,
  named,
  rovingListOf,
  rovingStartOf,
} from "../../../../formal/tabs/setups.ts";
import {
  actionLabel,
  initialStateWhere,
  parseAction,
  type StateGraph,
} from "../../../../scripts/formal/state-graph.ts";
import { type StepTable, stepTable } from "../../../../scripts/formal/step-table.ts";
import {
  booleanIn,
  indexOrNoneIn,
  type TlaValue,
  varsMatch,
} from "../../../../scripts/formal/tla-value.ts";
import { repositoryRoot } from "../../../../scripts/repository-root.ts";
import { pressKey } from "#/tests/support/press-key.ts";
import { opened } from "#/tests/support/opening.ts";
import type { GraphReplay } from "#/tests/support/graph-replay.ts";
import type { createAgent as CreateAgent } from "../../../../packages/core/src/headless.ts";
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
  valueOf,
} from "#/tests/support/tabs.ts";

export const rovingListModel = "formal/tabs/RovingList.tla";
export const controlledTabsModel = "formal/tabs/ControlledTabs.tla";
const appHearsTheRequest = "appHearsTheRequest";
const agentSets = "agent";
const noTab = "none";
const headless = `/@fs${realpathSync(join(repositoryRoot, "packages/core/dist/headless.js"))}`;

const heldValueWarning = new RegExp(
  '^warning: \\[ui-sdk\\] tabs#\\S+: asked for `value` "\\w+" .*and `value` stayed "\\w+"\\.',
);

type Seen = { selected: number | null; focused: number | null; inPanel?: boolean };
type Asked = { value: number | null; focused: number | null; stop?: number | null };
type StopRule = { stop: (selection: Seen) => number | null | undefined; says: string };

function tabIn(parameters: readonly TlaValue[]): number {
  const [index] = parameters;
  if (typeof index !== "number") throw new Error(`${JSON.stringify(parameters)} names no tab.`);
  return index;
}

function requestIn(parameters: readonly TlaValue[]): number | null {
  return parameters[0] === noTab ? null : tabIn(parameters);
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
  const stop = rule.stop(selection);
  if (stop === undefined) expect(reading.tabStops, "the list has one tab stop").toHaveLength(1);
  else expect(reading.tabStops, rule.says).toEqual([named(names, stop)]);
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
    stop: () => shown.stop,
    says: "the one tab stop is where the model keeps it: the tab a key or a taken request focused, else the app's value, else the first tab",
  };
}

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

function agentIn(list: string, names: string[]) {
  return async (page: Page, parameters: TlaValue[]) => {
    const request = named(names, requestIn(parameters));
    const value = request === null ? null : valueOf(request);
    const { ok, error } = await page.evaluate(
      async ([module, ref, request]) => {
        const { createAgent }: { createAgent: typeof CreateAgent } = await import(module);
        const agent = await createAgent();
        const result = await agent.act({
          steps: [{ ref, action: "setValue", args: [request] }],
        });
        return { ok: result.ok, error: result.error?.message };
      },
      [headless, list, value] as const,
    );
    const { selected } = await selectionOn(page, list, names);
    expect(
      { ok, shown: named(names, selected) === request },
      `the agent is told that its step took exactly when the list then shows what it asked for${error === undefined ? "" : `; it was told: ${error}`}`,
    ).toEqual({ ok, shown: ok });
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
    if (action === agentSets) {
      return `an agent sets ${named(names, requestIn(parameters)) ?? "no tab"}`;
    }
    return "press the app's Select none";
  };
}

export function rovingReplay(graph: StateGraph, setup: TabsSetup): GraphReplay<Seen> {
  const names = tabNamesOf(setup.list);
  const roving = rovingListOf(setup);
  const start = initialStateWhere(graph, rovingListModel, (vars) =>
    varsMatch(vars, rovingStartOf(setup)),
  );
  return {
    name: setup.list,
    table: stepTable(graph, start, (vars) => ({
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
    reset: (page, url) => opened(page, url, "hydrated"),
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

function withoutAgent(graph: StateGraph): StateGraph {
  return { ...graph, edges: graph.edges.filter(({ action }) => action !== agentSets) };
}

function controlledTable(
  graph: StateGraph,
  setup: ControlledSetup,
  driver: Driver,
): StepTable<Asked> {
  const start = initialStateWhere(graph, controlledTabsModel, (vars) =>
    varsMatch(vars, controlledStartOf(setup)),
  );
  return stepTable(
    graph,
    start,
    (vars) => ({
      value: indexOrNoneIn(vars.value, setup.list),
      focused: indexOrNoneIn(vars.focused, setup.list),
      ...(driver === "user" ? { stop: indexOrNoneIn(vars.stop, setup.list) } : {}),
    }),
    [appHearsTheRequest],
  );
}

type Driver = "user" | "agent";

function controlledReplay(
  graph: StateGraph,
  setup: ControlledSetup,
  app: AppReading,
  driver: Driver,
): GraphReplay<Asked> {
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
  const byTheUser = controlledTable(withoutAgent(graph), setup, "user");
  const agentLabels = [
    actionLabel(agentSets, [noTab]),
    ...names.map((_, index) => actionLabel(agentSets, [index])),
  ];
  return {
    name: setup.list,
    table: driver === "user" ? byTheUser : controlledTable(graph, setup, driver),
    actions: {
      click: clickIn(setup.list, names),
      press: pressIn({ name: setup.list, names, list: roving }),
      appSelectsNone: (page) => page.getByRole("button", { name: "Select none" }).click(),
      ...(driver === "agent" ? { [agentSets]: agentIn(setup.list, names) } : {}),
    },
    alsoFrom: ({ focused }) => [
      ...names.map((_, index) => actionLabel("click", [index])),
      ...keyLabels(focused),
      ...(driver === "agent" ? agentLabels : []),
    ],
    ...(driver === "agent"
      ? {
          tests: (from: Asked, label: string) =>
            parseAction(label).action === agentSets ||
            ![...byTheUser.states.values()].some(
              (known) => known.value === from.value && known.focused === from.focused,
            ),
        }
      : {}),
    shown: (label, to) =>
      label === refusedClick
        ? { value: to.value, ...(to.stop === undefined ? {} : { stop: to.stop }) }
        : to,
    reset: (page, url) =>
      opened(
        page,
        url,
        "hydrated",
        driver === "agent" && !setup.follows ? { reportsToTheConsole: heldValueWarning } : {},
      ),
    read: async (page) => ({
      value: await app.value(page, names),
      focused: (await selectionOn(page, setup.list, names)).focused,
      ...(driver === "user" ? { stop: await stopOn(page, setup.list, names) } : {}),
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

export function controlledReplays(graph: StateGraph, driver: Driver): GraphReplay<Asked>[] {
  return [
    controlledReplay(
      graph,
      controlledSetupOf(controlled),
      {
        value: async (page, names) => {
          const text = await page.getByRole("status", { name: "Controlled value" }).textContent();
          return indexIn(names, names.find((name) => valueOf(name) === text) ?? null);
        },
        count: noCount,
        countedPerInternalStep: 0,
      },
      driver,
    ),
    controlledReplay(
      graph,
      controlledSetupOf(held),
      {
        value: async (page, names) => (await selectionOn(page, held, names)).selected,
        count: async (page) =>
          Number(await page.getByRole("status", { name: "Held requests" }).textContent()),
        countedPerInternalStep: 1,
      },
      driver,
    ),
  ];
}
