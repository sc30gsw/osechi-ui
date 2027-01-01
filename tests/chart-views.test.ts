import { globSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import { parse } from "yaml";
import { besideModel, type ChartSetup, modelOfChart } from "#/scripts/formal/chart.ts";
import { reachedIn, reachedOf } from "#/scripts/formal/reached.ts";
import { checkedGraph, typeScriptModelSuffix } from "#/scripts/formal/tlc.ts";
import { edgesFrom, type GraphEdge, type StateGraph } from "#/scripts/formal/state-graph.ts";
import { tlaText, type TlaValue, type Vars, varsMatch } from "#/scripts/formal/tla-value.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";
import * as controlled from "#/formal/tabs/ControlledTabs.view.ts";
import * as roving from "#/formal/tabs/RovingList.view.ts";
import * as stepOver from "#/formal/tabs/StepOver.view.ts";

const noTab = -1;
const noRequest = -2;
const onDrafts = { value: 0, focused: 1, asked: noRequest, refused: 2 };

test("a click tells whether the tab refuses it or has focus, and a key is told as a key", () => {
  const asked = { ...onDrafts, asked: 1 };

  expect(controlled.step("click", onDrafts, asked)).toBe("you click the tab that has focus");
  expect(controlled.step("click", onDrafts, { ...onDrafts, focused: 2 })).toBe(
    "you click the tab that refuses it",
  );
  expect(controlled.step("click", { ...onDrafts, focused: noTab }, asked)).toBe("you click a tab");
  expect(controlled.step("press", onDrafts, asked)).toBe("you press a key");
});

test("an agent's request is told by whether the app is asked for a tab, for no tab or for nothing", () => {
  expect(controlled.step("agentSets", onDrafts, { ...onDrafts, asked: 1 })).toBe(
    "an agent asks for a tab",
  );
  expect(controlled.step("agentSets", onDrafts, { ...onDrafts, asked: noTab })).toBe(
    "an agent asks for no tab",
  );
  expect(controlled.step("agentSets", onDrafts, onDrafts)).toBe(
    "an agent sets what the app holds, or no tab",
  );
});

test("a view reads the model's numbers for no tab and no request in words", () => {
  expect(controlled.state(onDrafts)).toBe("Focus is on a tab the app does not hold");
  expect(controlled.state({ ...onDrafts, value: 1 })).toBe("Focus is on the tab the app holds");
  expect(controlled.state({ ...onDrafts, value: noTab })).toBe("The app holds no tab");
  expect(controlled.state({ ...onDrafts, focused: noTab })).toBe(
    "The app holds a tab, and focus is on none",
  );
  expect(controlled.state({ ...onDrafts, asked: noTab })).toBe("The app has a request to hear");
  expect(roving.state({ selected: noTab, focused: 1, inPanel: false })).toBe(
    "no tab selected, focus on Notes",
  );
  expect(roving.state({ selected: 1, focused: noTab, inPanel: true })).toBe(
    "Notes selected, focus on the panel of Notes",
  );
  expect(roving.group({ selected: noTab })).toBe("Nothing selected");
  const unpressed = { pressed: false, handled: false, to: noTab, from: 0 };
  expect(stepOver.state(unpressed)).toBe("focus on Overview");
  expect(stepOver.group(unpressed)).toBe("Before the key");
});

test("a view refuses a tab its list does not have, rather than drawing it as undefined", () => {
  expect(() => roving.state({ selected: 4, focused: noTab, inPanel: false })).toThrow(
    "4 is no tab of Archive, Notes, Files, Trash.",
  );
  expect(() => stepOver.state({ pressed: true, handled: true, to: 4, from: 0 })).toThrow(
    "4 is no tab of Overview, Billing, Members, Security.",
  );
});

test("each title names the tabs of the setup it draws", () => {
  expect(controlled.title).toContain("with Inbox, Drafts and Locked,");
  expect(controlled.title).toContain("and Locked refusing a click");
  expect(roving.title).toContain("with Archive and Trash disabled");
  expect(stepOver.title).toContain("with Billing disabled");
});

type View = { step: (action: string, from: unknown, to: unknown) => string | null };
type ChartStep = { label: string; from: Vars; to: Vars };

const chartModels = globSync("formal/**/*.chart.ts", { cwd: repositoryRoot }).map((file) =>
  modelOfChart(file),
);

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

function nameForTheView(model: string, { action, label }: GraphEdge): string {
  return model.endsWith(typeScriptModelSuffix) ? action : label;
}

function chartStepsOf(model: string, graph: StateGraph, setup: ChartSetup): ChartStep[] {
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
    for (const edge of out.get(id) ?? []) {
      const { from, to } = edge;
      steps.push({ label: nameForTheView(model, edge), from: varsOf(from), to: varsOf(to) });
      if (!reached.has(to)) {
        reached.add(to);
        pending.push(to);
      }
    }
  }
  return steps;
}

function repeatsTheName(said: string, name: string): boolean {
  return /[A-Z_]/.test(name) ? said.includes(name) : said === name;
}

function wordsOfSteps(view: View, steps: readonly ChartStep[]): string[] {
  return steps.flatMap(({ label, from, to }) => {
    const said = view.step(label, asThePluginGives(from), asThePluginGives(to));
    if (said === null) return [];
    return said.trim() === "" || repeatsTheName(said, label)
      ? [`${label}: the view says "${said}", which is no sentence of its own`]
      : [];
  });
}

async function chartStepsOfModel(model: string): Promise<ChartStep[]> {
  const loaded: { setup: ChartSetup } = await import(
    pathToFileURL(join(repositoryRoot, besideModel(model, ".chart.ts"))).href
  );
  return chartStepsOf(model, await checkedGraph(model), loaded.setup);
}

const typeScriptModels = trackedFiles().filter((file) => /^formal\/.+\.tla\.ts$/.test(file));

test.each(typeScriptModels)(
  "%s holds every rule, and reaches the starts, the states and the steps that its .chart.ts gives",
  { tags: ["rule:tla-model-specification"], timeout: 180_000 },
  async (model) => {
    expect(reachedIn(await checkedGraph(model))).toEqual(await reachedOf(model));
  },
);

test.each(chartModels)(
  "the title of %s is one title in the chart's settings, where a colon or a hash would end it",
  async (model) => {
    const view: { title: string } = await import(
      pathToFileURL(join(repositoryRoot, besideModel(model, ".view.ts"))).href
    );

    expect(parse(`title: ${view.title}`)).toEqual({ title: view.title });
  },
);

test.each(chartModels)(
  "the view of %s tells each step of its chart in the operator's words, never by the name of its action",
  async (model) => {
    const view: View = await import(
      pathToFileURL(join(repositoryRoot, besideModel(model, ".view.ts"))).href
    );
    const steps = await chartStepsOfModel(model);

    expect(steps.length).toBeGreaterThan(0);
    expect(
      steps.filter(
        ({ label, from, to }) =>
          view.step(label, asThePluginGives(from), asThePluginGives(to)) !== null,
      ),
      "a view that hides every step leaves a chart with no arrow to read",
    ).not.toHaveLength(0);
    expect(wordsOfSteps(view, steps)).toEqual([]);
  },
  180_000,
);

test.each(chartModels)(
  "the view of %s gives no state of its chart as the parent of another, which the statechart plugin refuses",
  async (model) => {
    const view: { state: (vars: unknown) => unknown } = await import(
      pathToFileURL(join(repositoryRoot, besideModel(model, ".view.ts"))).href
    );
    const steps = await chartStepsOfModel(model);
    const paths = steps
      .flatMap(({ from, to }) => [from, to])
      .map((vars) => view.state(asThePluginGives(vars)))
      .filter((state): state is string[] => Array.isArray(state));
    const states = new Set(paths.map((path) => JSON.stringify(path)));
    const parents = paths.flatMap((path) =>
      path.slice(1).map((_, at) => JSON.stringify(path.slice(0, at + 1))),
    );

    expect([...new Set(parents)].filter((parent) => states.has(parent))).toEqual([]);
  },
  180_000,
);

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

test.each(chartModels.filter((model) => model.endsWith(typeScriptModelSuffix)))(
  "the view of %s gives each state as words or a path of words, because the tool that draws a model in TypeScript takes no regions",
  async (model) => {
    const view: { state: (vars: unknown) => unknown } = await import(
      pathToFileURL(join(repositoryRoot, besideModel(model, ".view.ts"))).href
    );
    const steps = await chartStepsOfModel(model);
    const words = steps
      .flatMap(({ from, to }) => [from, to])
      .flatMap((vars) => [view.state(asThePluginGives(vars))].flat());

    expect(words.filter((word) => typeof word !== "string")).toEqual([]);
  },
  180_000,
);
