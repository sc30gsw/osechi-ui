import { render } from "@solidjs/web";
import { createMemo, createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import { stringIn, type TlaValue, type Vars } from "../../../scripts/formal/tla-value.ts";
import { library } from "#/tests/popover-pages.tsx";

const { TableOfContents } = library;

const model = formalModels.tableOfContents;
const headings = ["a", "b"];
const apart = 300;

const listIn = (value: TlaValue) =>
  Array.isArray(value) ? value.map((heading) => stringIn(heading, "TableOfContents")) : [];

const givenAtFirst: Readonly<Record<string, { depth: number; value: string; id?: string }[]>> = {
  named: headings.map((id) => ({ depth: 2, value: id, id })),
  unnamed: headings.map((value) => ({ depth: 2, value })),
};

function mountedIn(vars: Vars) {
  const initial = stringIn(vars.initial, "TableOfContents");
  let page: readonly string[] = listIn(vars.page);
  let top = Number(vars.top);
  const text = document.createElement("div");
  const host = document.createElement("div");
  document.body.append(text, host);
  const scrollTo = (place: number) => {
    if (place === top) return;
    top = place;
    for (const heading of text.children) placed(heading as HTMLElement);
    window.dispatchEvent(new Event("scroll"));
  };
  const placed = (heading: HTMLElement) => {
    heading.style.top = `${(headings.indexOf(heading.id) - top) * apart}px`;
  };
  const changePage = (next: readonly string[]) => {
    for (const heading of text.querySelectorAll("h2"))
      if (!next.includes(heading.id)) heading.remove();
    for (const id of next) {
      if (document.getElementById(id) !== null) continue;
      const heading = document.createElement("h2");
      Object.assign(heading, { id, textContent: id });
      Object.assign(heading.style, { position: "fixed", margin: "0" });
      heading.scrollIntoView = () => {
        if (heading.isConnected) scrollTo(headings.indexOf(id));
      };
      placed(heading);
      text[id === "a" ? "prepend" : "append"](heading);
    }
    page = next;
  };
  changePage(page);

  const [mayRead, setMayRead] = createSignal(false);
  let readAgain = () => undefined as void;
  const dispose = render(() => {
    const selector = createMemo(() => (mayRead() ? "h2" : new Promise<string>(() => undefined)));
    return (
      <TableOfContents
        initialData={givenAtFirst[initial]}
        scrollSpyOptions={{ selector }}
        reinitializeRef={(reinitialize) => {
          readAgain = reinitialize;
        }}
      />
    );
  }, host);
  flush();
  const controls = () => [...host.querySelectorAll<HTMLElement>(".osechi-TableOfContents-control")];
  let pressed: { element: HTMLElement; at: number } | undefined;
  const press = (at: number) => {
    const element = controls()[at];
    element.focus();
    pressed = { element, at };
    element.click();
  };
  const appear = (id: string) => () =>
    changePage(headings.filter((each) => each === id || page.includes(each)));
  const leave = (id: string) => () => changePage(page.filter((each) => each !== id));
  const steps: Readonly<Record<string, () => void>> = {
    firstRead: () => setMayRead(true),
    reinitialize: () => readAgain(),
    scroll: () => scrollTo(1 - top),
    appearA: appear("a"),
    appearB: appear("b"),
    leaveA: leave("a"),
    leaveB: leave("b"),
    pressFirst: () => press(0),
    pressSecond: () => press(1),
  };
  const focusNow = (shown: readonly HTMLElement[]) => {
    const at = shown.findIndex((control) => control === document.activeElement);
    if (at === -1) return "nothing";
    if (initial !== "unnamed") return shown[at].textContent;
    expect(shown[at], "the control that was pressed").toBe(pressed?.element);
    return String(at + 1);
  };
  return {
    take: (label: string) => {
      steps[label]();
      flush();
    },
    read: () => {
      const shown = controls();
      return {
        page,
        shown: shown.map((control) => control.textContent),
        top,
        active: shown.findIndex((control) => control.ariaCurrent === "location") + 1,
        focus: focusNow(shown),
      };
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
      text.remove();
      flush();
    },
  };
}

test(
  "a TableOfContents takes every step of its model from every state: the controls it shows, the heading at the top of the page, the active control and the one that has the focus",
  { tags: ["rule:restated-model-table-of-contents-tied"], timeout: 120_000 },
  async () => {
    const graph = await modelGraph(model);
    const reached = new Map(
      graph.initial.map((start) => [start.id, new Set(reachedFrom(graph, start.id))]),
    );
    const pathTo = (id: string) =>
      graph.initial
        .filter((start) => reached.get(start.id)?.has(id))
        .map((start) => ({ start, path: pathBetween(graph, start.id, id) }))
        .reduce((best, each) => (each.path.length < best.path.length ? each : best));
    let taken = 0;
    for (const from of graph.states.keys()) {
      const { start, path } = pathTo(from);
      for (const edge of graph.out.get(from) ?? []) {
        const steps = [...path, edge].map(({ label }) => label);
        using contents = mountedIn(varsOf(graph, start.id));
        for (const step of steps) contents.take(step);
        const { initial: _initial, read: _read, ...expected } = varsOf(graph, edge.to);
        expect(contents.read(), `${start.id}: ${steps.join(", ")}`).toEqual(expected);
        taken += 1;
      }
    }
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);
