import { globSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import { parse } from "yaml";
import { besideModel, type ChartSetup, modelOfChart } from "#/scripts/formal/chart.ts";
import { checkedGraph, typeScriptModelSuffix } from "#/scripts/formal/tlc.ts";
import { edgesFrom, type GraphEdge, type StateGraph } from "#/scripts/formal/state-graph.ts";
import { tlaText, type TlaValue, type Vars, varsMatch } from "#/scripts/formal/tla-value.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";
import * as controlled from "#/formal/tabs/ControlledTabs.view.ts";
import * as roving from "#/formal/tabs/RovingList.view.ts";
import * as stepOver from "#/formal/tabs/StepOver.view.ts";

const noRequest = "Undefined";
const onDrafts = { value: 0, focused: 1, asked: noRequest, refused: 2 };

test("a click on the tab that has focus is told as a click, and a key that stays on it by its name", () => {
  const asked = { ...onDrafts, asked: 1 };

  expect(controlled.step("click_1", onDrafts, asked)).toBe("you click Drafts, which has focus");
  expect(controlled.step("press_Enter", onDrafts, asked)).toBe("you press Enter");
  expect(controlled.step("press_End", onDrafts, asked)).toBe("you press End");
  expect(controlled.step("click_2", onDrafts, { ...onDrafts, focused: 2 })).toBe(
    "you click Locked, which it refuses",
  );
  expect(controlled.step("click_1", { ...onDrafts, focused: "Null" }, asked)).toBe(
    "you go to Drafts",
  );
  expect(controlled.step("press_ArrowLeft", onDrafts, { ...onDrafts, focused: 0 })).toBe(
    "you go to Inbox",
  );
});

test("an agent's request is told by the tab it names, or as no tab", () => {
  expect(controlled.step("agent_1", onDrafts, onDrafts)).toBe("an agent sets Drafts");
  expect(controlled.step("agent_none", onDrafts, onDrafts)).toBe("an agent sets no tab");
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
  expect(controlled.state({ ...onDrafts, focused: "Null", asked: 1 })).toEqual([
    "the app holds Inbox",
    "focus on no tab, and the app is asked for Drafts",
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
