import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, stringIn } from "../../../scripts/formal/tla-value.ts";
import { createScroller, type ScrollerDragHandlers } from "#/src/index.ts";
import { flush, mount, reportAfterDispose, unmount } from "#/tests/support/browser-harness.ts";
import { box, button } from "#/tests/support/dom.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";

const handlerOf = {
  mousedown: "onMouseDown",
  mousemove: "onMouseMove",
  mouseup: "onMouseUp",
  mouseleave: "onMouseLeave",
} as const satisfies Record<string, keyof ScrollerDragHandlers>;

function strip(draggable: () => boolean) {
  const element = box("");
  Object.assign(element.style, { width: "200px", overflow: "auto", padding: "0" });
  const content = box("", element);
  content.style.width = "2000px";
  const link = button("link", content);
  const scroller = mount(() => createScroller({ draggable }));
  for (const [type, handler] of Object.entries(handlerOf)) {
    element.addEventListener(type, (event) => scroller.dragHandlers[handler](event as MouseEvent));
  }
  scroller.ref(element);
  flush();
  const send = (type: string, x = 0) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x });
    link.dispatchEvent(event);
    return event;
  };
  return { element, scroller, link, send };
}

test("a drag over text keeps the page's selection empty, and focus still goes to what was pressed", async () => {
  const { element, scroller, send } = strip(() => true);
  element.scrollLeft = 60;
  send("mousedown", 100);
  send("mousemove", 40);
  flush();

  expect([scroller.isDragging(), element.scrollLeft]).toEqual([true, 120]);
  expect(document.getSelection()?.toString()).toBe("");
  expect(send("mousedown", 40).defaultPrevented).toBe(false);
});

test("a strip disposed in the task of a drag's release leaves no timer behind", () => {
  const { scroller, send } = strip(() => true);
  send("mousedown", 100);
  send("mousemove", 40);
  flush();
  expect(scroller.isDragging()).toBe(true);
  send("mouseup", 40);

  expect(reportAfterDispose()).toEqual([]);
});

const graph = await modelGraph(formalModels.scroller);
const inTheModel = "the scroller replay";
const pressedAt = 100;

function modelled(draggableAtFirst: boolean) {
  const settings = { draggable: draggableAtFirst };
  const page = strip(() => settings.draggable);
  const clicks: Event[] = [];
  page.link.addEventListener("click", (event) => clicks.push(event));
  const steps: Readonly<Record<string, () => string>> = {
    press: () => {
      page.send("mousedown", pressedAt);
      return "none";
    },
    moveNear: () => {
      page.send("mousemove", pressedAt + 5);
      return "none";
    },
    moveFar: () => {
      page.send("mousemove", pressedAt + 6);
      return "none";
    },
    release: () => {
      page.send("mouseup");
      return "none";
    },
    leave: () => {
      page.element.dispatchEvent(new MouseEvent("mouseleave"));
      return "none";
    },
    noClickFollows: () => {
      vi.runAllTimers();
      return "none";
    },
    clickInside: () => {
      clicks.length = 0;
      const { defaultPrevented } = page.send("click");
      expect(clicks.length).toBe(defaultPrevented ? 0 : 1);
      return defaultPrevented ? "swallowed" : "reaches";
    },
    switchDraggable: () => {
      settings.draggable = !settings.draggable;
      return "none";
    },
  };
  return {
    scroller: page.scroller,
    take: ({ label }: GraphEdge) => {
      const step = steps[label];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      return step();
    },
  };
}

for (const start of graph.initial) {
  const draggable = booleanIn(start.vars.draggable, inTheModel);
  test(
    `every step the scroller model takes from a strip that is ${draggable ? "" : "not "}draggable at the start gives the drag and the click the model holds, and the next click is swallowed as the model says`,
    { tags: ["rule:restated-model-scroll-to-tied"] },
    () => {
      const steps = reachedFrom(graph, start.id).flatMap((from) =>
        (graph.out.get(from) ?? []).map((edge) => ({ from, edge })),
      );
      expect(steps).not.toEqual([]);
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      onTestFinished(() => {
        vi.useRealTimers();
      });
      for (const { from, edge } of steps) {
        const { scroller, take } = modelled(draggable);
        for (const step of pathBetween(graph, start.id, from)) take(step);
        const click = take(edge);
        flush();
        const dragging = scroller.isDragging();
        const next = graph.out.get(edge.to)?.find(({ label }) => label === "clickInside");
        if (next === undefined) throw new Error("the model takes no click.");
        const to = varsOf(graph, edge.to);
        expect(
          [dragging, click, take(next)],
          `${edge.label} from ${keyOf(varsOf(graph, from))}`,
        ).toEqual([
          booleanIn(to.dragging, inTheModel),
          stringIn(to.click, inTheModel),
          stringIn(varsOf(graph, next.to).click, inTheModel),
        ]);
        unmount();
        document.body.replaceChildren();
      }
    },
  );
}
