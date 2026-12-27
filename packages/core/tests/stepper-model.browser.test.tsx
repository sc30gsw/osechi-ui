import { render } from "@solidjs/web";
import { createSignal, flush, For, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { server } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { numberIn, type Vars } from "../../../scripts/formal/tla-value.ts";

const { createStepper, Stepper } = (await import("#/dist/index.js")) as typeof Library;

const model = formalModels.stepper;

const upTo = (count: number) => Array.from({ length: count }, (_, index) => index);

function mountedIn(vars: Vars) {
  const first = numberIn(vars.active, model);
  const byApp = vars.owner === "app";
  const [active, setActive] = createSignal(first);
  const [count, setCount] = createSignal(numberIn(vars.count, model));
  const [withCompleted, setWithCompleted] = createSignal(vars.completed === true);
  let takes = false;
  let controller: Library.StepperController | undefined;
  const Page = () => {
    controller = createStepper({
      active: byApp ? active : undefined,
      defaultActive: first,
      onActiveChange: (next) => {
        if (takes) setActive(next);
      },
    });
    return (
      <Stepper controller={controller} allowNextStepsSelect={vars.linear !== true}>
        <For each={upTo(count())}>
          {(index) => <Stepper.Step label="Step">{`Content ${index}`}</Stepper.Step>}
        </For>
        <Show when={withCompleted()}>
          <Stepper.Completed>Completed</Stepper.Completed>
        </Show>
      </Stepper>
    );
  };
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Page />, host);
  flush();
  const steps = () => [...host.querySelectorAll("button")];
  const asked = () => {
    if (controller === undefined) throw new Error("the page made no controller.");
    return controller;
  };
  return {
    dispose: () => {
      dispose();
      host.remove();
    },
    take: ({ action, parameters }: GraphEdge) => {
      const [given] = parameters;
      const press = () => steps()[Number(given)].click();
      const moves: Record<string, () => void> = {
        next: () => asked().next(),
        previous: () => asked().previous(),
        first: () => asked().first(),
        last: () => asked().last(),
        complete: () => asked().complete(),
      };
      const others: Record<string, () => void> = {
        press,
        take: press,
        refuse: typeof given === "string" && given in moves ? moves[given] : press,
        set: () => asked().setActive(Number(given)),
        add: () => setCount((held) => held + 1),
        remove: () => setCount((held) => held - 1),
        switch: () => setWithCompleted((held) => !held),
      };
      takes = action !== "refuse";
      (moves[action] ?? others[action])();
      flush();
    },
    seen: () => ({
      active: asked().active(),
      count: asked().getStepCount(),
      states: steps().map(({ dataset }) =>
        "progress" in dataset ? "progress" : "completed" in dataset ? "completed" : "inactive",
      ),
      pressable: steps().flatMap((step, index) => (step.tabIndex === 0 ? [index] : [])),
      content: [...host.querySelectorAll(".osechi-Stepper-content")].map(
        ({ textContent }) => textContent,
      ),
    }),
  };
}

function expectedIn(vars: Vars) {
  const active = numberIn(vars.active, model);
  const count = numberIn(vars.count, model);
  const past = vars.completed === true ? ["Completed"] : [];
  return {
    active,
    count,
    states: upTo(count).map((index) => {
      if (index === active) return "progress";
      return index < active ? "completed" : "inactive";
    }),
    pressable: upTo(count).filter((index) => vars.linear !== true || index < active),
    content: active < count ? [`Content ${active}`] : past,
  };
}

test.for([
  ["own", false, "a Stepper that holds its step"],
  ["own", true, "a Stepper that holds its step and closes the later ones"],
  ["app", false, "a Stepper whose app holds the step"],
  ["app", true, "a Stepper whose app holds the step and closes the later ones"],
] as const)(
  "%s, %s: %s takes every step of its model from every state: the active step, the state of each step, the ones that take a press, and the content",
  { tags: ["rule:restated-model-stepper-tied"], timeout: 120_000 },
  async ([owner, linear]) => {
    const graph = await modelGraph(model);
    const errors: string[] = [];
    const hear = (event: ErrorEvent) => void errors.push(event.message);
    window.addEventListener("error", hear);
    const isOurs = (vars: Vars) => vars.owner === owner && vars.linear === linear;
    const start = graph.initial.find(({ vars }) => isOurs(vars));
    if (start === undefined) throw new Error(`the model has no stepper of ${owner} to start from.`);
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
    const ofTheStart = [...graph.out].filter(([id]) => isOurs(varsOf(graph, id)));
    expect(taken.size).toBe(ofTheStart.flatMap(([, out]) => out).length);
  },
);
