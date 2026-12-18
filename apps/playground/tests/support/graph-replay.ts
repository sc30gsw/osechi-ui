import type { Page } from "playwright";
import { type Browser, describe } from "@e2e-dev/web";
import { type App, expect } from "e2e";
import { parseAction } from "../../../../scripts/formal/state-graph.ts";
import { pathBetween, type StepTable } from "../../../../scripts/formal/step-table.ts";
import { keyOf, type TlaValue } from "../../../../scripts/formal/tla-value.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import type { manuallyOpenedTest } from "#/tests/support/e2e-playground.ts";

function playgroundUrl(app: App): string {
  if (app.baseUrl === undefined) throw new Error("the playground target has no base URL");
  return `${app.baseUrl}/`;
}

export type GraphReplay<State extends object> = {
  name: string;
  table: StepTable<State>;
  actions: Readonly<Record<string, (page: Page, parameters: TlaValue[]) => Promise<void>>>;
  alsoFrom: (state: State) => string[];
  tests?: (from: State, label: string) => boolean;
  shown: (label: string, to: State) => Partial<State>;
  reset: (page: Page, url: string) => Promise<void>;
  read: (page: Page) => Promise<State>;
  agrees: (page: Page, shown: Partial<State>) => Promise<void>;
  count: (page: Page) => Promise<number>;
  countedPerInternalStep: 0 | 1;
  told: (state: Partial<State>) => string;
  toldAct: (label: string) => string;
  recorded?: {
    isolate: (browser: Browser, page: Page) => Promise<void>;
    before: (browser: Browser, told: string) => Promise<void>;
    after: (browser: Browser, told: string) => Promise<void>;
  };
};

type Replay<State> = { from: State; label: string; to: State; internal: number; name: string };

function settled(page: Page): Promise<void> {
  return page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())), 0);
      }),
  );
}

export function projected<State extends object>(
  state: State,
  shown: Partial<State>,
): Record<string, unknown> {
  return Object.fromEntries(Object.keys(shown).map((key) => [key, Reflect.get(state, key)]));
}

function agreesOn<State extends object>(state: State, shown: Partial<State>): boolean {
  return keyOf(projected(state, shown)) === keyOf(shown);
}

function replaysOf<State extends object>(replay: GraphReplay<State>): Replay<State>[] {
  return [...replay.table.states.values()].flatMap((from) => {
    const steps = replay.table.steps.get(keyOf(from)) ?? new Map();
    const labels = [...new Set([...steps.keys(), ...replay.alsoFrom(from)])].sort((one, other) =>
      one.localeCompare(other),
    );
    return labels
      .filter((label) => replay.tests?.(from, label) ?? true)
      .map((label) => {
        const step = steps.get(label);
        const to = step?.to ?? from;
        return {
          from,
          label,
          to,
          internal: step?.internal ?? 0,
          name: `in ${replay.name}, ${replay.told(from)}, ${replay.toldAct(label)}: ${replay.told(replay.shown(label, to))}`,
        };
      });
  });
}

export function replayGraph<State extends object>(
  replay: GraphReplay<State>,
  test: typeof manuallyOpenedTest,
): void {
  describe(`every step of the model of ${replay.name}`, { serial: true }, () => {
    let page: Page;
    let url: string;
    let started = false;
    let reached: Partial<State> = replay.table.start;

    const perform = async (label: string) => {
      const { action, parameters } = parseAction(label);
      const act = replay.actions[action];
      if (act === undefined) throw new Error(`${replay.name}: the replay cannot ${label}.`);
      await act(page, parameters);
    };

    const startOver = async () => {
      await replay.reset(page, url);
      await replay.agrees(page, replay.table.start);
      return replay.table.start;
    };

    const bringTo = async (from: State) => {
      const now = await replay.read(page);
      if (!agreesOn(now, reached)) {
        throw new Error(
          `${replay.name}: the page left the state the last step reached. It shows ${keyOf(now)}, and the model reached ${keyOf(reached)}.`,
        );
      }
      reached = {};
      const known = replay.table.states.has(keyOf(now)) ? now : await startOver();
      const path =
        pathBetween(replay.table, known, from) ??
        pathBetween(replay.table, await startOver(), from);
      if (path === undefined) {
        throw new Error(`${replay.name}: the model reaches no ${keyOf(from)} from its start.`);
      }
      for (const label of path) await perform(label);
      await replay.agrees(page, from);
    };

    test(`the replay performs every action the model of ${replay.name} takes`, async ({
      platform: _platform,
    }) => {
      const taken = [...replay.table.steps.values()].flatMap((steps) =>
        [...steps.keys()].map((label) => parseAction(label).action),
      );
      expect([...new Set(taken)].filter((action) => replay.actions[action] === undefined)).toEqual(
        [],
      );
    });

    for (const { from, label, to, internal, name } of replaysOf(replay)) {
      test(name, async ({ browser, app }) => {
        url = playgroundUrl(app);
        if (!started) await app.open("/");
        page = playwrightPage(browser);
        if (!started) {
          await replay.reset(page, url);
          started = true;
          reached = replay.table.start;
        }
        await replay.recorded?.isolate(browser, page);
        await bringTo(from);
        await replay.recorded?.before(browser, name);
        const counted = await replay.count(page);
        await perform(label);
        const shown = replay.shown(label, to);
        await replay.agrees(page, shown);
        await settled(page);
        await replay.agrees(page, shown);
        await replay.recorded?.after(browser, name);
        expect(
          (await replay.count(page)) - counted,
          "the app heard each request the model's internal steps deliver, once",
        ).toBe(internal * replay.countedPerInternalStep);
        reached = shown;
      });
    }
  });
}
