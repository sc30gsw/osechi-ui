import { expect, onTestFinished, test, vi } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, stringIn } from "../../../scripts/formal/tla-value.ts";
import { createScroller } from "#/src/index.ts";
import { flush, mount, reportAfterDispose, unmount } from "#/tests/support/browser-harness.ts";
import { box, button, engineWait, settled } from "#/tests/support/dom.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";

function strip(draggable: () => boolean) {
  const element = box("");
  Object.assign(element.style, { width: "200px", overflow: "auto", padding: "0" });
  const content = box("", element);
  content.style.width = "2000px";
  const link = button("link", content);
  const scroller = mount(() => createScroller({ draggable }));
  element.addEventListener("mousedown", scroller.dragHandlers.onMouseDown);
  scroller.ref(element);
  flush();
  const send = (type: string, x = 0, init: MouseEventInit = {}, target: Element = link) => {
    const buttons = type === "mousemove" ? 1 : 0;
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      buttons,
      ...init,
    });
    target.dispatchEvent(event);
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

for (const options of [undefined, { scrollAmount: 100 }]) {
  test(`with ${options ? "an amount alone" : "no options"} it tells which way the content goes on, also as content that came later grows`, async () => {
    const element = box("");
    Object.assign(element.style, { width: "200px", overflow: "auto", padding: "0" });
    const first = box("first", element);
    const scroller = mount(() => createScroller(options));
    scroller.ref(element);
    flush();
    const goesOn = () => (flush(), scroller.canScrollEnd());
    expect(goesOn()).toBe(false);

    const later = box("later", element);
    first.append("more");
    await settled();
    expect(goesOn()).toBe(false);
    later.style.width = "2000px";
    await expect.poll(goesOn, engineWait).toBe(true);
  });
}

test("a strip disposed in the task of a drag's release leaves no timer behind", () => {
  const { scroller, send } = strip(() => true);
  send("mousedown", 100);
  send("mousemove", 40);
  flush();
  expect(scroller.isDragging()).toBe(true);
  send("mouseup", 40);

  expect(reportAfterDispose()).toEqual([]);
});

const graph = await modelGraph("formal/scroller/Scroller.tla.ts");
const inTheModel = "the scroller replay";
const pressedAt = 100;

function modelled(draggableAtFirst: boolean) {
  const settings = { draggable: draggableAtFirst };
  const page = strip(() => settings.draggable);
  const outside = button("outside");
  const clicks: Event[] = [];
  outside.addEventListener("click", (event) => clicks.push(event));
  const steps: Readonly<Record<string, () => string>> = {
    press: () => {
      page.send("mousedown", pressedAt);
      return "none";
    },
    moveNear: () => {
      page.send("mousemove", pressedAt + 5, {}, outside);
      return "none";
    },
    moveFar: () => {
      page.send("mousemove", pressedAt + 6, {}, outside);
      return "none";
    },
    pressOther: () => {
      page.send("mousedown", pressedAt, { button: 2 });
      return "none";
    },
    pressKey: () => {
      outside.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      return "none";
    },
    release: () => {
      page.send("mouseup", pressedAt, {}, outside);
      return "none";
    },
    releaseOther: () => {
      page.send("mouseup", pressedAt, { button: 2 }, outside);
      return "none";
    },
    moveWithNoButton: () => {
      page.send("mousemove", pressedAt + 6, { buttons: 0 }, outside);
      return "none";
    },
    browserDrags: () => {
      page.link.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true }));
      return "none";
    },
    windowLosesFocus: () => {
      window.dispatchEvent(new FocusEvent("blur"));
      return "none";
    },
    leave: () => {
      page.element.dispatchEvent(new MouseEvent("mouseleave"));
      return "none";
    },
    releaseTaskEnds: () => {
      vi.runAllTimers();
      return "none";
    },
    clickArrives: () => {
      clicks.length = 0;
      const { defaultPrevented } = page.send("click", 0, {}, outside);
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
    `every step the scroller model takes from a strip that is ${draggable ? "" : "not "}draggable at the start gives the drag and the click the model holds, and a click anywhere is swallowed as the model says`,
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
        const next = graph.out.get(edge.to)?.find(({ label }) => label === "clickArrives");
        if (next === undefined) throw new Error("the model takes no click.");
        const to = varsOf(graph, edge.to);
        expect(
          [dragging, click, take(next)],
          `${edge.label} from ${keyOf(varsOf(graph, from))}`,
        ).toEqual([
          stringIn(to.drag, inTheModel) !== "none",
          stringIn(to.click, inTheModel),
          stringIn(varsOf(graph, next.to).click, inTheModel),
        ]);
        unmount();
        document.body.replaceChildren();
      }
    },
  );
}

test("a press before the content was first measured says that nothing is left to scroll", () => {
  const { scroller, send } = strip(() => true);

  send("mousedown", 100);
  flush();
  expect([scroller.isDragging(), scroller.canScrollStart(), scroller.canScrollEnd()]).toEqual([
    true,
    false,
    false,
  ]);
});
