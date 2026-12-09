import { globSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import { besideModel, type ChartSetup, modelSuffix } from "#/scripts/formal/chart.ts";
import { checkedGraph } from "#/scripts/formal/run.ts";
import { edgesFrom, type StateGraph } from "#/scripts/formal/state-graph.ts";
import { tlaText, type TlaValue, type Vars, varsMatch } from "#/scripts/formal/tla-value.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";
import * as controlled from "#/formal/tabs/controlled-tabs.view.ts";
import * as roving from "#/formal/tabs/roving-list.view.ts";
import * as stepOver from "#/formal/tabs/step-over.view.ts";

const noRequest = "Undefined";
const onDrafts = { value: 0, focused: 1, asked: noRequest, refused: 2 };

test("a click on the tab that has focus is told as a click, and Enter or Space on it as a key", () => {
  const asked = { ...onDrafts, asked: 1 };

  expect(controlled.step("click", onDrafts, asked)).toBe("you click Drafts, which has focus");
  expect(controlled.step("press", onDrafts, asked)).toBe("you press Enter or Space");
  expect(controlled.step("click", onDrafts, { ...onDrafts, focused: 2 })).toBe(
    "you click Locked, which it refuses",
  );
  expect(controlled.step("click", { ...onDrafts, focused: "Null" }, asked)).toBe(
    "you go to Drafts",
  );
  expect(controlled.step("press", onDrafts, { ...onDrafts, focused: 0 })).toBe("you go to Inbox");
});

test("a view reads the model's Null and Undefined as no tab and no request", () => {
  expect(controlled.state({ ...onDrafts, value: "Null", focused: "Null" })).toEqual([
    "the app holds none",
    "focus on no tab",
  ]);
  expect(controlled.state({ ...onDrafts, asked: 1 })).toEqual([
    "the app holds Inbox",
    "focus on Drafts, which the app is asked for",
  ]);
  expect(roving.state({ selected: "Null", focused: 1, inPanel: false })).toBe(
    "no tab selected, focus on Notes",
  );
  expect(roving.state({ selected: 1, focused: "Null", inPanel: true })).toBe(
    "Notes selected, focus on the panel of Notes",
  );
  expect(roving.group({ selected: "Null" })).toBe("Nothing selected");
  expect(stepOver.state({ stepped: "Null", from: 0 })).toBe("focus on Overview");
  expect(stepOver.group({ stepped: "Null", from: 0 })).toBe("Before the key");
});

test("a view refuses a tab its list does not have, rather than drawing it as undefined", () => {
  expect(() => controlled.state({ ...onDrafts, focused: 3 })).toThrow(
    "3 is no tab of Inbox, Drafts, Locked.",
  );
  expect(() => roving.state({ selected: 4, focused: "Null", inPanel: false })).toThrow(
    "4 is no tab of Archive, Notes, Files, Trash.",
  );
  expect(() => stepOver.state({ stepped: { handled: true, to: 4 }, from: 0 })).toThrow(
    "4 is no tab of Overview, Billing, Members, Security.",
  );
});

test("each title names the tabs of the setup it draws", () => {
  expect(controlled.title).toContain("with Inbox, Drafts and Locked,");
  expect(controlled.title).toContain("and Locked refusing a click");
  expect(roving.title).toContain("with Archive and Trash disabled");
  expect(stepOver.title).toContain("with Billing disabled");
});

type View = { step: (action: string, from: unknown, to: unknown) => string };
type ChartStep = { label: string; from: Vars; to: Vars };

const chartModels = globSync("formal/**/*.chart.ts", { cwd: repositoryRoot }).map((file) =>
  file.replace(/\.chart\.ts$/, modelSuffix),
);

function cutAtFirstQuote(label: string): string {
  return label.split('"')[0] ?? label;
}

function asThePluginGives(value: TlaValue): unknown {
  if (value === null || value === undefined) return tlaText(value);
  if (Array.isArray(value)) return value.map(asThePluginGives);
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([name, field]) => [name, asThePluginGives(field)]),
    );
  }
  return value;
}

function chartStepsOf(graph: StateGraph, setup: ChartSetup): ChartStep[] {
  const out = edgesFrom(graph);
  const reached = new Set(
    [...graph.states.values()]
      .filter(({ initial, vars }) => initial && varsMatch(vars, setup))
      .map(({ id }) => id),
  );
  const pending = [...reached];
  const steps: ChartStep[] = [];
  const varsOf = (id: string) => graph.states.get(id)?.vars ?? {};
  for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
    for (const { label, from, to } of out.get(id) ?? []) {
      steps.push({ label, from: varsOf(from), to: varsOf(to) });
      if (!reached.has(to)) {
        reached.add(to);
        pending.push(to);
      }
    }
  }
  return steps;
}

function labelDisagreements(view: View, steps: readonly ChartStep[]): string[] {
  return steps.flatMap(({ label, from, to }) => {
    const [before, after] = [asThePluginGives(from), asThePluginGives(to)];
    const whole = view.step(label, before, after);
    const cut = view.step(cutAtFirstQuote(label), before, after);
    return whole === cut
      ? []
      : [`${label}: "${whole}" for the whole label, "${cut}" for ${cutAtFirstQuote(label)}`];
  });
}

async function chartStepsOfModel(model: string): Promise<ChartStep[]> {
  const loaded: { setup: ChartSetup } = await import(
    pathToFileURL(join(repositoryRoot, besideModel(model, ".chart.ts"))).href
  );
  return chartStepsOf(await checkedGraph(model), loaded.setup);
}

test.each(chartModels)(
  "the view of %s tells each step of its chart the same for tla-ts's whole action label as for the label the statechart plugin passes, cut at its first quote",
  async (model) => {
    const view: View = await import(
      pathToFileURL(join(repositoryRoot, besideModel(model, ".view.ts"))).href
    );
    const steps = await chartStepsOfModel(model);

    expect(steps.length).toBeGreaterThan(0);
    expect(labelDisagreements(view, steps)).toEqual([]);
  },
  60_000,
);

test("a view that reads a key out of the action label tells the whole label and the cut one apart", async () => {
  const steps = await chartStepsOfModel("formal/tabs/roving-list.model.ts");
  const readsTheKey: View = {
    step: (action) => `you press ${action.slice(action.indexOf("(") + 1, -1)}`,
  };

  expect(steps.some(({ label }) => cutAtFirstQuote(label) !== label)).toBe(true);
  expect(labelDisagreements(readsTheKey, steps)).not.toEqual([]);
}, 60_000);

const statechartColors = ["blue", "orange", "purple", "yellow", "teal", "tan", "pink"];

test.each(chartModels)(
  "the view of %s colours each group it has with a colour the statechart plugin draws",
  { tags: ["rule:model-chart-drawn-pstack"] },
  async (model) => {
    const view: { colors?: Readonly<Record<string, string>> } = await import(
      pathToFileURL(join(repositoryRoot, besideModel(model, ".view.ts"))).href
    );
    const refused = Object.entries(view.colors ?? {}).filter(
      ([, color]) => !statechartColors.includes(color),
    );

    expect(refused).toEqual([]);
  },
);
