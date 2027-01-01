import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { breaksOf } from "#/scripts/formal/kernel-breaks.ts";
import { guardedBy } from "#/scripts/formal/model-guards.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const kernel = "src/light.ts";
const model = "formal/Light.tla.ts";
const light = [
  'type Light = "red" | "green";',
  "export function after(light: Light, waited: boolean): Light {",
  '  return light === "red" && waited ? "green" : "red";',
  "}",
  "",
].join("\n");

const modelWith = (rules: string) =>
  [
    'import { TLA } from "tla";',
    'import { after } from "#/src/light.ts";',
    'let light: "red" | "green" = "red";',
    "let waited = false;",
    "export const wait = () => { waited = true; };",
    "export const turn = () => { light = after(light, waited); waited = false; };",
    rules,
    "",
  ].join("\n");

const turnsOnlyAfterAWait =
  'export const turnsOnlyAfterAWait = TLA.always((before: { light: string; waited: boolean }) => before.light === light || light === "red" || before.waited);';
const eachTurnChangesTheLight =
  "export const eachTurnChangesTheLight = TLA.always((before: { light: string; waited: boolean }) => !before.waited || waited || before.light !== light);";

const treeOf = (rules: string) => ({
  "package.json": JSON.stringify({ type: "module", imports: { "#/*": "./*" } }),
  [kernel]: light,
  [model]: modelWith(rules),
});

test("a kernel's breaks swap each comparison, each logic operator and each word of its values, leave out each field it gives, and leave its types alone", () => {
  expect(breaksOf(light).map(({ name }) => name)).toEqual([
    "line 3: === becomes !==",
    'line 3: "red" becomes "green"',
    "line 3: && becomes ||",
    'line 3: "green" becomes "red"',
    'line 3: "red" becomes "green"',
  ]);
});

test("a kernel's breaks leave out each field that an object is given", () => {
  const kept = "export const after = (at: { x: number }) => ({ x: at.x, y });";
  expect(breaksOf(kept)).toEqual([
    { name: "line 1: x: at.x is left out", source: kept.replace("x: at.x", "...{}") },
    { name: "line 1: y is left out", source: kept.replace(", y }", ", ...{} }") },
  ]);
});

test("a kernel's breaks give each list one more of the words that lists hold or of its own items, take each item out of it, and turn it round", () => {
  const listing = 'export const calls = (is: boolean) => (is ? ["end", "start"] : []);';
  expect(breaksOf(listing).map(({ name }) => name)).toEqual([
    'line 1: ["end", "start"] becomes ["end", "start", "end"]',
    'line 1: ["end", "start"] becomes ["end", "start", "start"]',
    'line 1: ["end", "start"] becomes ["start"]',
    'line 1: ["end", "start"] becomes ["end"]',
    'line 1: ["end", "start"] becomes ["start", "end"]',
    'line 1: "end" becomes "start"',
    'line 1: "start" becomes "end"',
    'line 1: [] becomes ["end"]',
    'line 1: [] becomes ["start"]',
  ]);
  expect(breaksOf("export const at = [0, 0];").map(({ name }) => name)).toEqual([
    "line 1: [0, 0] becomes [0, 0, 0]",
    "line 1: [0, 0] becomes [0]",
  ]);
});

test("a break of the kernel that the model's rules let through is named, and a model with the missing rule lets none through", async () => {
  const missedWith = (rules: string) =>
    inTemporaryTree(treeOf(rules), async (root) => (await guardedBy(model, [kernel], root)).missed);

  expect(await missedWith(turnsOnlyAfterAWait)).toContain(
    `${kernel}, line 3: "green" becomes "red"`,
  );
  expect(await missedWith(`${turnsOnlyAfterAWait}\n${eachTurnChangesTheLight}`)).toEqual([]);
});

const jump = (body: string) => `export const jump = () => { light = "green"; ${body} };`;

test("a rule that a step of a TypeScript model throws is named as the rule it breaks", async () => {
  await inTemporaryTree(
    treeOf(jump('if (light === "green") throw new Error("noJump");')),
    async (root) => {
      expect((await runTlc(model, { root })).rule).toBe("noJump");
    },
  );
});

test("a TypeScript model with a step that throws at every call is refused, because tla-ts leaves the step out and passes", async () => {
  await inTemporaryTree(treeOf(jump('throw new Error("noJump");')), async (root) => {
    await expect(runTlc(model, { root })).rejects.toThrow(
      "tla-ts calls no jump: every call of it throws",
    );
  });
});

test("a TypeScript model with a step that tla-ts cannot call is refused, because tla-ts leaves the step out and passes", async () => {
  const mixes = "export const mixes = (wait: 0 | 5 | '') => { waited = wait === ''; };";
  await inTemporaryTree(treeOf(mixes), async (root) => {
    await expect(runTlc(model, { root })).rejects.toThrow(
      "tla-ts calls no mixes: its parameter wait is a union of string and number",
    );
  });
});

test("a TypeScript model with a step that no state allows is refused, and a break of the kernel that leaves no state for a step is not", async () => {
  const idles = 'export const idles = () => { if (String(light) === "blue") waited = true; };';
  await inTemporaryTree(treeOf(idles), async (root) => {
    await expect(checkedGraph(model, { root })).rejects.toThrow(
      "never takes idles, so no rule checks it",
    );
  });

  const stops = 'export const stop_all = () => { if (light === "green") light = "red"; };';
  await inTemporaryTree(treeOf(stops), async (root) => {
    const { missed, unfinished } = await guardedBy(model, [kernel], root);
    expect(missed).toContain(`${kernel}, line 3: "green" becomes "red"`);
    expect(unfinished).toEqual([]);
  });
});

test("an error that the engine throws in a step breaks the model, rather than leaving the step out", async () => {
  const reads = 'if (light === "green") throw new TypeError("no light to read");';
  await inTemporaryTree(treeOf(jump(reads)), async (root) => {
    expect((await runTlc(model, { root })).rule).toBe("no light to read");
  });
});

test("a kernel that returns nothing breaks a model that takes its answer apart", async () => {
  const takes =
    "const given = (is: boolean) => (is ? { to: light } : undefined) as { to: typeof light };";
  const step = "export const take = () => { const { to } = given(!waited); light = to; };";
  await inTemporaryTree(treeOf(`${takes}\n${step}`), async (root) => {
    expect((await runTlc(model, { root })).rule).toContain("the message that Node writes");
  });
});

test("a break whose check gives no verdict counts as unfinished and never as refused", async () => {
  await inTemporaryTree(treeOf(turnsOnlyAfterAWait), async (root) => {
    await checkedGraph(model, { root });
    const guarded = await guardedBy(model, [kernel], root, { longestCheckMs: 1 });
    expect(guarded.unfinished).toHaveLength(guarded.breaks);
  });
});

test(
  "the kept graph of a TypeScript model is not given again once the code it calls changes",
  { tags: ["rule:tlc-graph-kept-by-content"] },
  async () => {
    await inTemporaryTree(treeOf(""), async (root) => {
      expect((await checkedGraph(model, { root })).states.size).toBe(4);
      writeFileSync(join(root, kernel), light.replace('? "green"', '? "red"'));
      expect((await checkedGraph(model, { root })).states.size).toBe(2);
    });
  },
);

const speeds = [
  "let speed!: 1 | 2 | 3;",
  "export const slow_down = () => { if (speed === 3) speed = 2; };",
].join("\n");

test("a TypeScript model asked for its graph from some of its starts gives the part of the whole graph that those starts reach", async () => {
  await inTemporaryTree(treeOf(speeds), async (root) => {
    const whole = await checkedGraph(model, { root });
    const reachedFrom = async (...starts: number[]) => {
      const { states, edges } = await checkedGraph(model, {
        root,
        from: starts.map((speed) => ({ speed, light: "red" })),
      });
      const startsAt = [...states.values()].filter(({ initial }) => initial);
      return {
        starts: new Set(startsAt.map(({ vars }) => vars.speed)),
        speeds: new Set([...states.values()].map(({ vars }) => vars.speed)),
        states: states.size,
        edges: edges.length,
      };
    };
    const edgesAt = (...held: number[]) =>
      whole.edges.filter(({ from }) => held.includes(Number(whole.states.get(from)?.vars.speed)))
        .length;

    expect(whole.states.size).toBe(12);
    expect(await reachedFrom(1)).toEqual({
      starts: new Set([1]),
      speeds: new Set([1]),
      states: 4,
      edges: edgesAt(1),
    });
    expect(await reachedFrom(1, 3)).toEqual({
      starts: new Set([1, 3]),
      speeds: new Set([1, 2, 3]),
      states: 12,
      edges: edgesAt(1, 2, 3),
    });
    await expect(reachedFrom(4)).rejects.toThrow("has no start that matches");
  });
});

const turnsGreen =
  'const isGreen = () => light === "green";\nexport const isRed = TLA.leadsTo(() => !isGreen(), isGreen);';
const fairly = (...steps: string[]) =>
  modelWith([turnsGreen, ...steps.map((step) => `TLA.fair(${step});`)].join("\n"));

test("a TypeScript model with a rule that leads to another state gives its whole graph, and no graph once that rule breaks", async () => {
  const waitsFairly = fairly("wait");
  const bothFair = fairly("wait", "turn");
  await inTemporaryTree({ ...treeOf(""), [model]: bothFair }, async (root) => {
    const { states, edges } = await checkedGraph(model, { root });
    expect(states.size).toBe(4);
    expect(new Set(edges.map(({ label }) => label))).toEqual(new Set(["wait", "turn"]));
  });
  await inTemporaryTree({ ...treeOf(""), [model]: waitsFairly }, async (root) => {
    await expect(checkedGraph(model, { root })).rejects.toThrow("isRed broke");
    await expect(checkedGraph(model, { root, from: [{ light: "red" }] })).rejects.toThrow(
      "isRed broke",
    );
  });
});

test("a rule that leads to another state takes no step out of the graph, however its source is laid out", async () => {
  const stay = "export const stay = (by: 1 | 2) => { if (by === 1) waited = waited; };";
  const always =
    "export const holds = TLA.always(\n  (before: { waited: boolean }) => before.waited || !before.waited,\n);";
  const isGreen = 'const isGreen = () => light === "green";';
  const layouts = [
    "export const isRed = TLA.leadsTo(() => !isGreen(), isGreen); // why",
    "export const isRed = TLA.leadsTo(() => {\n  return !isGreen();\n}, isGreen);",
    "export const isRed = TLA.leadsTo(\n  () => !isGreen(),\n  isGreen,\n);",
  ];
  for (const rule of layouts) {
    const rules = [isGreen, rule, "TLA.fair(wait);", "TLA.fair(turn);", stay, always].join("\n");
    await inTemporaryTree(treeOf(rules), async (root) => {
      const { edges } = await checkedGraph(model, { root });
      expect(new Set(edges.map(({ action }) => action)), rule).toEqual(
        new Set(["wait", "turn", "stay"]),
      );
    });
  }
});

test("a TypeScript model with a rule that its graph can't leave out is refused", async () => {
  const rules = `${turnsGreen.replace("export const isRed", "const isRed")}\nexport { isRed };`;
  await inTemporaryTree(treeOf(rules), async (root) => {
    await expect(checkedGraph(model, { root })).rejects.toThrow("its graph can't leave out");
  });
});

test("a step of a TypeScript model that takes values gives its action's name and those values", async () => {
  const stepsWith =
    'export const paint = (to: "red" | "green", times: 1 | 2) => { light = to; waited = times === 2; };';
  await inTemporaryTree(treeOf(stepsWith), async (root) => {
    const { edges } = await checkedGraph(model, { root });
    expect(edges.filter(({ label }) => label === 'paint("green",2)').at(0)).toMatchObject({
      action: "paint",
      parameters: ["green", 2],
    });
  });
});
