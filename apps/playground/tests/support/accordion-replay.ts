import { realpathSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { expect } from "e2e";
import { accordionModel, accordionStartOf } from "../../../../formal/accordion/setups.ts";
import { movementKeys } from "../../../../packages/core/src/roving-step.ts";
import {
  actionLabel,
  initialStateWhere,
  parseAction,
  type StateGraph,
} from "../../../../scripts/formal/state-graph.ts";
import { stepTable } from "../../../../scripts/formal/step-table.ts";
import {
  indexOrNoneIn,
  numbersIn,
  type TlaValue,
  varsMatch,
} from "../../../../scripts/formal/tla-value.ts";
import {
  accordionNames,
  accordionTestIds,
  keptAccordion,
  modelledAccordion,
  accordionPanelOf,
  type AccordionSetup,
} from "#/src/sections/accordion-setups.ts";
import { type GraphReplay, projected } from "#/tests/support/graph-replay.ts";
import { opened } from "#/tests/support/opening.ts";
import { pressKey } from "#/tests/support/press-key.ts";

import { repositoryRoot } from "../../../../scripts/repository-root.ts";
import type { createAgent as CreateAgent } from "../../../../packages/core/src/headless.ts";

type Seen = { open: number[]; focused: number | null };

type PlaygroundAccordion = {
  setup: AccordionSetup;
  testId: string;
  name: string;
  where: string;
};

export const playgroundAccordions: readonly PlaygroundAccordion[] = [
  {
    setup: modelledAccordion,
    testId: accordionTestIds.modelled,
    name: accordionNames.modelled,
    where: "the modelled accordion",
  },
  {
    setup: keptAccordion,
    testId: accordionTestIds.kept,
    name: accordionNames.kept,
    where: "the kept accordion",
  },
];

function controlIn(parameters: readonly TlaValue[]): number {
  const [index] = parameters;
  if (typeof index !== "number") throw new Error(`${JSON.stringify(parameters)} names no control.`);
  return index;
}

function keyIn(parameters: readonly TlaValue[]) {
  const [key] = parameters;
  const found = movementKeys({ vertical: true, rightToLeft: false }).find((each) => each === key);
  if (found === undefined) throw new Error(`${JSON.stringify(parameters)} names no key.`);
  return found;
}

const agentSets = "agentSets";
const headless = `/@fs${realpathSync(join(repositoryRoot, "packages/core/dist/headless.js"))}`;

function itemsIn(parameters: readonly TlaValue[]): number[] {
  return parameters.map((parameter) => controlIn([parameter]));
}

type Driver = "user" | "agent";

export function accordionReplay(
  graph: StateGraph,
  driver: Driver,
  playground: PlaygroundAccordion,
): GraphReplay<Seen> {
  const { setup, testId, name, where } = playground;
  const controls = `[data-testid="${testId}"] [data-accordion-control]`;
  const labels = setup.items.map(({ label }) => label);

  function control(page: Page, index: number) {
    return page.locator(controls).nth(index);
  }

  function seenOn(page: Page): Promise<Seen> {
    return page
      .locator(controls)
      .evaluateAll((nodes) => ({
        open: nodes.flatMap((node, index) =>
          node.getAttribute("aria-expanded") === "true" ? [index] : [],
        ),
        focused: nodes.findIndex((node) => node === document.activeElement),
      }))
      .then(({ open, focused }) => ({ open, focused: focused === -1 ? null : focused }));
  }

  function shownPanels(page: Page): Promise<string[]> {
    const accordion = page.locator(`[data-testid="${testId}"]`);
    return Promise.all(
      labels.map(async (label) =>
        (await accordion.getByText(accordionPanelOf(label), { exact: true }).isVisible())
          ? [label]
          : [],
      ),
    ).then((each) => each.flat());
  }

  async function agrees(page: Page, shown: Partial<Seen>): Promise<void> {
    await expect
      .poll(
        async () => {
          const seen = await seenOn(page);
          return projected(seen, shown);
        },
        { timeout: 1_000, intervals: [50] },
      )
      .toEqual(shown);
    const { open } = await seenOn(page);
    await expect
      .poll(() => shownPanels(page), { timeout: 2_000, intervals: [50] })
      .toEqual(open.map((index) => labels[index]));
  }

  function named(index: number | null | undefined): string {
    return index === null || index === undefined ? "no control" : (labels[index] ?? "no control");
  }

  const disabledPresses = setup.items.flatMap(({ disabled }, index) =>
    disabled ? [actionLabel("pressDisabledControl", [index])] : [],
  );

  async function agentSetsOn(page: Page, parameters: TlaValue[]): Promise<void> {
    const values = itemsIn(parameters).map((index) => setup.items[index]?.value);
    const { ok, error } = await page.evaluate(
      async ([module, accordionName, request]) => {
        const { createAgent }: { createAgent: typeof CreateAgent } = await import(module);
        const agent = await createAgent();
        const entry = agent
          .snapshot()
          .find((each) => each.component === "accordion" && each.label === accordionName);
        if (entry === undefined) {
          throw new Error(`the agent's snapshot has no accordion named ${accordionName}.`);
        }
        const result = await agent.act({
          steps: [{ ref: entry.ref, action: "setValue", args: [request] }],
        });
        return { ok: result.ok, error: result.error?.message };
      },
      [headless, name, values] as const,
    );
    const { open } = await seenOn(page);
    expect(
      { ok, shown: JSON.stringify(open) === JSON.stringify(itemsIn(parameters)) },
      `the agent is told that its step took exactly when the accordion then shows what it asked for${error === undefined ? "" : `; it was told: ${error}`}`,
    ).toEqual({ ok, shown: ok });
  }

  function tableOf(from: StateGraph) {
    const start = initialStateWhere(from, accordionModel, (vars) =>
      varsMatch(vars, accordionStartOf(setup)),
    );
    return stepTable(from, start, (vars) => ({
      open: numbersIn(vars.open, where),
      focused: indexOrNoneIn(vars.focused, where),
    }));
  }

  const agentRequests = [
    actionLabel(agentSets),
    ...setup.items.map((_, index) => actionLabel(agentSets, [index])),
  ];

  const byTheUser = tableOf({
    ...graph,
    edges: graph.edges.filter(({ action }) => action !== agentSets),
  });
  return {
    name: where,
    table: driver === "user" ? byTheUser : tableOf(graph),
    actions: {
      pressControl: async (page, parameters) => {
        const button = control(page, controlIn(parameters));
        await button.click(
          (await button.getAttribute("aria-disabled")) === "true" ? { force: true } : {},
        );
      },
      pressDisabledControl: (page, parameters) =>
        control(page, controlIn(parameters)).click({ force: true }),
      ...(driver === "agent" ? { [agentSets]: agentSetsOn } : {}),
      press: async (page, parameters) => {
        const key = keyIn(parameters);
        expect(
          await pressKey(page, key),
          `the accordion prevents the default of ${key}, a key it moves focus with`,
        ).toBe(true);
      },
    },
    alsoFrom: () => [...disabledPresses, ...(driver === "agent" ? agentRequests : [])],
    ...(driver === "agent"
      ? {
          tests: (from: Seen, label: string) =>
            parseAction(label).action === agentSets ||
            ![...byTheUser.states.values()].some(
              (known) =>
                known.focused === from.focused &&
                JSON.stringify(known.open) === JSON.stringify(from.open),
            ),
        }
      : {}),
    shown: (label, to) =>
      parseAction(label).action === "pressDisabledControl" ? { open: to.open } : to,
    reset: (page, url) => opened(page, url, "hydrated"),
    read: seenOn,
    agrees,
    count: () => Promise.resolve(0),
    countedPerInternalStep: 0,
    told: ({ open, focused }) =>
      `with ${open === undefined ? "the items as they were" : open.length === 0 ? "every item closed" : `${open.map((index) => labels[index]).join(" and ")} open`}${focused === undefined ? "" : ` and focus on ${named(focused)}`}`,
    toldAct: (label) => {
      const { action, parameters } = parseAction(label);
      if (action === "pressControl") return `press ${labels[controlIn(parameters)]}`;
      if (action === agentSets) {
        const items = itemsIn(parameters).map((index) => labels[index]);
        return items.length === 0
          ? "an agent closes every item"
          : `an agent opens ${items.join(" and ")}`;
      }
      if (action === "pressDisabledControl") {
        return `press the disabled ${labels[controlIn(parameters)]}`;
      }
      return `press ${keyIn(parameters)}`;
    },
  };
}

export function accordionReplays(graph: StateGraph, driver: Driver): GraphReplay<Seen>[] {
  return playgroundAccordions.map((playground) => accordionReplay(graph, driver, playground));
}
