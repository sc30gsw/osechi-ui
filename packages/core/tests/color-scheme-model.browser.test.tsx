import { render } from "@solidjs/web";
import { createSignal, Errored, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = (await import("#/dist/index.js")) as typeof Library;
const { OsechiProvider, createColorScheme, createComputedColorScheme } = library;

type Scheme = Library.OsechiColorScheme;
type Forced = "light" | "dark" | undefined;

const where = "ColorScheme";
const storageKey = "osechi-color-scheme-value";
const darkQuery = matchMedia("(prefers-color-scheme: dark)");

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(async () => {
  localStorage.removeItem(storageKey);
  await commands.emulateColorScheme(null);
  expect(gate.finishDescribed()).toEqual([]);
});

const orNone = (value: string) => (value === "none" ? undefined : value);

async function systemPrefers(dark: boolean): Promise<void> {
  if (darkQuery.matches === dark) return;
  await commands.emulateColorScheme(dark ? "dark" : "light");
  await expect.poll(() => darkQuery.matches, { message: "the emulated system" }).toBe(dark);
}

async function providerAt(vars: Vars) {
  const stored = orNone(stringIn(vars.stored, where));
  if (stored === undefined) localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, stored);
  await systemPrefers(booleanIn(vars.prefersDark, where));
  const [force, setForce] = createSignal(orNone(stringIn(vars.force, where)) as Forced);
  const root = document.createElement("div");
  document.body.append(root);
  let controls: ReturnType<typeof createColorScheme> | undefined;
  let computed: (() => string) | undefined;
  function Reader() {
    controls = createColorScheme();
    computed = createComputedColorScheme();
    return <p>Content</p>;
  }
  const dispose = render(
    () => (
      <OsechiProvider
        defaultColorScheme={stringIn(vars.default, where) as Scheme}
        forceColorScheme={force()}
        getRootElement={() => root}
      >
        <Reader />
      </OsechiProvider>
    ),
    root,
  );
  flush();
  if (controls === undefined || computed === undefined) throw new Error("no controls rendered");
  const { colorScheme, setColorScheme, toggleColorScheme, clearColorScheme } = controls;
  const written = computed;
  const lift = (to: Forced) => {
    setForce(to);
    flush();
  };
  const actions: Readonly<Record<string, () => void | Promise<void>>> = {
    write: () => flush(),
    setLight: () => setColorScheme("light"),
    setDark: () => setColorScheme("dark"),
    setAuto: () => setColorScheme("auto"),
    toggle: toggleColorScheme,
    clear: clearColorScheme,
    flip: () => systemPrefers(!darkQuery.matches),
    forceLight: () => lift("light"),
    forceDark: () => lift("dark"),
    lift: () => lift(undefined),
  };
  return {
    take: async (action: string) => {
      const run = actions[action];
      if (run === undefined) throw new Error(`the provider has no step for ${action}.`);
      await run();
    },
    seen: () => ({
      attribute: root.getAttribute("data-osechi-color-scheme"),
      computed: written(),
      held: colorScheme(),
      stored: localStorage.getItem(storageKey),
    }),
    [Symbol.dispose]: () => {
      dispose();
      root.remove();
    },
  };
}

function shownIn(vars: Vars, stored: string | null) {
  const held = [vars.force, vars.stored, vars.default]
    .map((value) => orNone(stringIn(value, where)))
    .find((value) => value !== undefined);
  const written = stringIn(vars.written, where);
  return { attribute: written, computed: written, held, stored };
}

function storedAfter(action: string, to: Vars, before: string | null): string | null {
  if (action === "clear") return null;
  return action.startsWith("set") || action === "toggle" ? stringIn(to.stored, where) : before;
}

type Graph = Awaited<ReturnType<typeof modelGraph>>;
type Untaken = ReadonlyMap<string, Set<GraphEdge>>;

function pathToUntaken(graph: Graph, at: string, untaken: Untaken): GraphEdge[] | undefined {
  for (const id of reachedFrom(graph, at)) {
    const [edge] = untaken.get(id) ?? [];
    if (edge !== undefined) return [...pathBetween(graph, at, id), edge];
  }
  return undefined;
}

async function walkUntaken(graph: Graph, start: string, untaken: Untaken): Promise<number> {
  const startVars = varsOf(graph, start);
  using provider = await providerAt(startVars);
  let stored = orNone(stringIn(startVars.stored, where)) ?? null;
  let taken = 0;
  const agrees = async (after: string, vars: Vars) => {
    await expect
      .poll(provider.seen, { message: `${after}, at ${keyOf(vars)}` })
      .toEqual(shownIn(vars, stored));
  };
  const refusesControls = async (after: string, vars: Vars) => {
    for (const refused of ["setLight", "setDark", "setAuto", "toggle", "clear"]) {
      await provider.take(refused);
    }
    await agrees(`${after}, then every control`, vars);
  };
  await agrees("mounted", startVars);
  let path = pathToUntaken(graph, start, untaken);
  while (path !== undefined) {
    let at = start;
    for (const step of path) {
      await provider.take(step.action);
      at = step.to;
      const vars = varsOf(graph, at);
      stored = storedAfter(step.action, vars, stored);
      await agrees(step.action, vars);
      if (untaken.get(step.from)?.delete(step) === true) taken += 1;
      if (vars.force !== "none") await refusesControls(step.action, vars);
    }
    path = pathToUntaken(graph, at, untaken);
  }
  return taken;
}

test(
  "from every state of ColorScheme that has read its manager, the rendered provider takes each step of the model: it writes, holds and stores the model's scheme, and a forced one refuses its controls",
  { tags: ["rule:restated-model-color-scheme-tied"], timeout: 120_000 },
  async () => {
    const graph = await modelGraph(formalModels.colorScheme);
    const starts = graph.initial.flatMap(({ id }) =>
      (graph.out.get(id) ?? []).filter(({ action }) => action === "readManager"),
    );
    const left = new Set(starts.flatMap(({ to }) => reachedFrom(graph, to)));
    const untaken = new Map(
      [...left].map((id) => [id, new Set(graph.out.get(id))] as [string, Set<GraphEdge>]),
    );
    const steps = [...untaken.values()].reduce((sum, edges) => sum + edges.size, 0);
    let taken = 0;
    const walks = starts.flatMap(({ to }) => [...(untaken.get(to) ?? [])].map(() => to));
    for (const start of walks) {
      if (untaken.get(start)?.size === 0) continue;
      taken += await walkUntaken(graph, start, untaken);
    }
    expect(left.size).toBe(72);
    expect(taken).toBe(steps);
  },
);

test(
  "in every state of NestedScheme, the rendered provider owns its scheme, passes the outer one on or throws, as the model decides",
  { tags: ["rule:restated-model-color-scheme-tied"] },
  async () => {
    const graph = await modelGraph("formal/color-scheme/NestedScheme.tla.ts");
    const decisions = [...graph.states.values()].filter(({ vars }) => vars.decided === true);
    const shown = decisions.map(({ vars }) => {
      const root = document.createElement("div");
      const outerRoot = document.createElement("div");
      const page = document.documentElement;
      const pageScheme = page.getAttribute("data-osechi-color-scheme");
      document.body.append(outerRoot);
      outerRoot.append(root);
      let computed: (() => string) | undefined;
      const Inner = () => (
        <OsechiProvider
          {...(vars.hasRoot === true ? { getRootElement: () => root } : {})}
          {...(vars.givenScheme === true ? { forceColorScheme: "light" } : {})}
        >
          {(() => {
            computed = createComputedColorScheme();
            return "Content";
          })()}
        </OsechiProvider>
      );
      let refusal: string | undefined;
      const Attempt = () => (
        <Errored
          fallback={(error) => {
            refusal = String(error());
            return <p>Refused</p>;
          }}
        >
          <Inner />
        </Errored>
      );
      const dispose = render(
        () =>
          vars.inside === true ? (
            <OsechiProvider forceColorScheme="dark" getRootElement={() => outerRoot}>
              <Attempt />
            </OsechiProvider>
          ) : (
            <Attempt />
          ),
        root,
      );
      try {
        flush();
        if (refusal !== undefined) {
          expect(refusal).toContain("getRootElement");
          return { vars, decision: "throw" };
        }
        return { vars, decision: computed?.() === "dark" ? "pass" : "own" };
      } finally {
        dispose();
        outerRoot.remove();
        if (pageScheme === null) page.removeAttribute("data-osechi-color-scheme");
        else page.setAttribute("data-osechi-color-scheme", pageScheme);
      }
    });
    expect(shown.map(({ vars, decision }) => [keyOf(vars), decision])).toEqual(
      decisions.map(({ vars }) => [keyOf(vars), vars.decision]),
    );
    expect(decisions).toHaveLength(8);
  },
);
