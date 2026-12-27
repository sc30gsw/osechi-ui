import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { server } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { numberIn, stringIn, type TlaValue, type Vars } from "../../../scripts/formal/tla-value.ts";

const { Pagination } = (await import("#/dist/index.js")) as typeof Library;

const model = formalModels.pagination;

const edges = {
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
} as const;

function mountedIn(vars: Vars) {
  const first = numberIn(vars.page, model);
  const byApp = vars.owner === "app";
  const [page, setPage] = createSignal(first);
  const [total, setTotal] = createSignal(numberIn(vars.total, model));
  const [disabled, setDisabled] = createSignal(false);
  let takes = false;
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <>
        <input aria-label="Elsewhere" />
        <Pagination
          withEdges
          total={total()}
          value={byApp ? page() : undefined}
          defaultValue={first}
          disabled={disabled()}
          onChange={(next) => {
            if (takes) setPage(next);
          }}
        />
      </>
    ),
    host,
  );
  flush();
  const controls = () =>
    [...host.querySelectorAll("button")].map((control) => {
      const edge = Object.entries(edges).find(
        ([, name]) => name === control.getAttribute("aria-label"),
      );
      return { control, place: edge?.[0] ?? `p${control.textContent}` };
    });
  const elementAt = (place: string): HTMLElement | null | undefined =>
    place === "elsewhere"
      ? host.querySelector("input")
      : controls().find((each) => each.place === place)?.control;
  const blur = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  const pressTheFocused = (taken: boolean) => {
    takes = taken;
    (document.activeElement as HTMLElement).click();
  };
  const steps: Record<string, (parameter: TlaValue) => void> = {
    focus: (place) => (place === "nowhere" ? blur() : elementAt(stringIn(place, model))?.focus()),
    leave: () => {
      document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      blur();
    },
    press: () => pressTheFocused(false),
    take: () => pressTheFocused(true),
    refuse: () => pressTheFocused(false),
    write: (number) => setPage(Number(number)),
    resize: (number) => setTotal(Number(number)),
    switch: () => setDisabled((off) => !off),
  };
  return {
    dispose: () => {
      dispose();
      host.remove();
    },
    take: ({ action, parameters }: GraphEdge) => {
      steps[action](parameters[0]);
      flush();
      if (document.activeElement?.matches(":disabled")) blur();
    },
    seen: () => {
      const focused = controls().find(({ control }) => control === document.activeElement);
      return {
        page: host.querySelector('[aria-current="page"]')?.textContent,
        enabled: controls()
          .filter(({ control }) => !control.disabled)
          .map(({ place }) => place),
        focus:
          focused?.place ?? (document.activeElement === document.body ? "nowhere" : "elsewhere"),
      };
    },
  };
}

function expectedIn(vars: Vars) {
  const page = numberIn(vars.page, model);
  const total = numberIn(vars.total, model);
  const pages = Array.from({ length: total }, (_, index) => `p${index + 1}`);
  return {
    page: page > total ? undefined : String(page),
    enabled:
      vars.disabled === true
        ? []
        : [
            ...(page === 1 ? [] : ["first", "previous"]),
            ...pages,
            ...(page === total ? [] : ["next", "last"]),
          ],
    focus: stringIn(vars.focus, model),
  };
}

test.for([
  ["own", "a Pagination that holds its page"],
  ["app", "a Pagination whose app holds the page"],
] as const)(
  "%s: %s takes every step of its model from every state: the active page, the controls that are enabled, and where focus sits",
  { tags: ["rule:restated-model-pagination-tied"], timeout: 120_000 },
  async ([owner]) => {
    const graph = await modelGraph(model);
    const errors: string[] = [];
    const hear = (event: ErrorEvent) => void errors.push(event.message);
    window.addEventListener("error", hear);
    const start = graph.initial.find(({ vars }) => vars.owner === owner);
    if (start === undefined) throw new Error(`the model has no page of ${owner} to start from.`);
    const taken = new Set<GraphEdge>();
    const app = mountedIn(start.vars);
    expect(app.seen(), "at the start").toEqual(expectedIn(start.vars));
    const trail: string[] = [];
    await takeEveryStep(graph, start, async (edge) => {
      app.take(edge);
      trail.push(edge.label);
      taken.add(edge);
      const after = `in ${server.browser}, ${owner}, after ${trail.slice(-12).join(", ")}`;
      expect(app.seen(), after).toEqual(expectedIn(varsOf(graph, edge.to)));
    });
    app.dispose();
    window.removeEventListener("error", hear);
    expect(errors, "uncaught").toEqual([]);
    const ofTheOwner = [...graph.out].filter(([id]) => varsOf(graph, id).owner === owner);
    expect(taken.size).toBe(ofTheOwner.flatMap(([, out]) => out).length);
  },
);
