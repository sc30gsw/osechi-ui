import { createMemo } from "solid-js";
import { expect } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { ScrollerDragHandlers, ScrollerOptions, ScrollerState } from "#/src/index.ts";

const viewWidth = 200;
const contentWidth = 1000;
const lastScroll = contentWidth - viewWidth;

function strip(options: { rtl?: boolean; content?: number } = {}) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    width: `${viewWidth}px`,
    height: "40px",
    overflow: "auto",
    scrollbarWidth: "none",
    direction: options.rtl ? "rtl" : "ltr",
  });
  const content = document.createElement("div");
  Object.assign(content.style, { width: `${options.content ?? contentWidth}px`, height: "40px" });
  const link = document.createElement("button");
  link.textContent = "a card in the strip";
  content.append(link);
  element.append(content);
  document.body.append(element);
  return { element, content, link };
}

function spread(element: HTMLElement, handlers: ScrollerDragHandlers): void {
  element.addEventListener("mousedown", handlers.onMouseDown);
  element.addEventListener("mousemove", handlers.onMouseMove);
  element.addEventListener("mouseup", handlers.onMouseUp);
  element.addEventListener("mouseleave", handlers.onMouseLeave);
}

function mouse(target: Element, type: string, x = 0): MouseEvent {
  const event = new MouseEvent(type, {
    bubbles: type !== "mouseleave",
    cancelable: true,
    clientX: x,
  });
  target.dispatchEvent(event);
  return event;
}

function scrollerOn(
  { library, mount, flush }: PrimitiveBrowserEnv,
  element: HTMLElement,
  options?: ScrollerOptions,
) {
  const scroller = mount(() => library.createScroller(options));
  spread(element, scroller.dragHandlers);
  scroller.ref(element);
  flush();
  return scroller;
}

type Scroller = ReturnType<typeof scrollerOn>;

const sidesOf = (scroller: Scroller) => [scroller.canScrollStart(), scroller.canScrollEnd()];

function clicksOn(element: Element): Event[] {
  const clicks: Event[] = [];
  element.addEventListener("click", (event) => clicks.push(event));
  return clicks;
}

function scrollsAsked(
  { replaced }: PrimitiveBrowserEnv,
  element: HTMLElement,
  run: () => void,
): unknown[] {
  const asked: unknown[] = [];
  const restore = replaced(element, "scrollBy", ((options: unknown) => {
    asked.push(options);
  }) as HTMLElement["scrollBy"]);
  try {
    run();
  } finally {
    restore();
  }
  return asked;
}

export const createScrollerSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createScroller.sides.measured-once-the-ref-has-it",
      says: "says, soon after its ref has the element, whether content waits on each side, and that nothing does when all of it fits",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const scroller = scrollerOn(env, strip().element);
        expect(sidesOf(scroller)).toEqual([false, false]);
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        const measured: ScrollerState[] = [];
        const fits = scrollerOn(env, strip({ content: 100 }).element, {
          onScrollStateChange: (state) => measured.push(state),
        });
        await env.witnessed(measured, (seen) => seen.length > 0, "the measurement");
        env.flush();
        expect(sidesOf(fits)).toEqual([false, false]);
      },
    },
    {
      id: "createScroller.sides.follow-the-scroll",
      says: "follows the element's scrolls, and counts one pixel from an edge as at the edge",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element } = strip();
        const scroller = scrollerOn(env, element);
        for (const [left, sides] of [
          [lastScroll, [true, false]],
          [2, [true, true]],
          [1, [false, true]],
          [lastScroll - 2, [true, true]],
          [lastScroll - 1, [true, false]],
        ] as const) {
          element.scrollLeft = left;
          await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual(sides);
        }
      },
    },
    {
      id: "createScroller.sides.right-to-left",
      says: "in a right-to-left element, takes the right for the start",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element } = strip({ rtl: true });
        const scroller = scrollerOn(env, element);
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        element.scrollLeft = -300;
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([true, true]);
        element.scrollLeft = -lastScroll;
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([true, false]);
      },
    },
    {
      id: "createScroller.sides.follow-a-resize",
      says: "follows a change of the element's size and of its first child's size",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, content } = strip();
        const scroller = scrollerOn(env, element);
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        element.style.width = `${contentWidth}px`;
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, false]);
        content.style.width = `${contentWidth * 2}px`;
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
      },
    },
    {
      id: "createScroller.sides.follow-content-that-arrives",
      says: "follows content that is added later, and the size of the first child that came with it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, content } = strip({ content: 100 });
        const measured: ScrollerState[] = [];
        const scroller = scrollerOn(env, element, {
          onScrollStateChange: (state) => measured.push(state),
        });
        await env.witnessed(measured, (seen) => seen.length > 0, "the measurement");
        const arrived = strip().content;
        content.replaceWith(arrived);
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        arrived.style.width = "100px";
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, false]);
      },
    },
    {
      id: "createScroller.ref.arrives-late-or-moves",
      says: "follows an element that arrives after it was created, or takes the place of another, and that one alone",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const measured: ScrollerState[] = [];
        const { ref, canScrollStart, canScrollEnd } = env.mount(() =>
          env.library.createScroller({ onScrollStateChange: (state) => measured.push(state) }),
        );
        env.flush();
        const [first, second] = [strip().element, strip().element];
        ref(first);
        env.flush();
        await expect.poll(canScrollEnd, env.engineWait).toBe(true);
        ref(second);
        env.flush();
        second.scrollLeft = lastScroll;
        await expect.poll(canScrollStart, env.engineWait).toBe(true);
        const before = measured.length;
        const scrolls = env.record(first, "scroll");
        first.scrollLeft = 300;
        await env.witnessed(scrolls, (seen) => seen.length > 0, "the scroll of the first element");
        env.flush();
        expect([measured.length, canScrollEnd()]).toEqual([before, false]);
      },
    },
    {
      id: "createScroller.ref.element-removed",
      says: "is false everywhere, and drags nothing, once the branch that rendered its element is gone",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element } = strip();
        const { ref, canScrollEnd, isDragging, dragHandlers, scrollEnd } = env.mount(() =>
          env.library.createScroller(),
        );
        const leave = branch(() => ref(element));
        env.flush();
        await expect.poll(canScrollEnd, env.engineWait).toBe(true);
        dragHandlers.onMouseDown(new MouseEvent("mousedown"));
        env.flush();
        expect(isDragging()).toBe(true);
        leave();
        element.remove();
        env.flush();
        expect([canScrollEnd(), isDragging()]).toEqual([false, false]);
        const move = new MouseEvent("mousemove", { cancelable: true, clientX: 90 });
        dragHandlers.onMouseMove(move);
        dragHandlers.onMouseUp();
        dragHandlers.onMouseLeave();
        dragHandlers.onMouseDown(new MouseEvent("mousedown"));
        env.flush();
        expect([
          move.defaultPrevented,
          isDragging(),
          scrollsAsked(env, element, scrollEnd),
        ]).toEqual([false, false, []]);
      },
    },
    {
      id: "createScroller.callback.each-measurement",
      says: "calls onScrollStateChange with both sides at each measurement, for an answer equal to the one before too",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element } = strip();
        const measured: ScrollerState[] = [];
        const scroller = scrollerOn(env, element, {
          onScrollStateChange: (state) => measured.push(state),
        });
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        const before = measured.length;
        element.dispatchEvent(new Event("scroll"));
        element.dispatchEvent(new Event("scroll"));
        expect(measured.slice(before)).toEqual([
          { canScrollStart: false, canScrollEnd: true },
          { canScrollStart: false, canScrollEnd: true },
        ]);
      },
    },
    {
      id: "createScroller.command.scrolls-by-the-amount",
      says: "scrolls smoothly by scrollAmount, 200 pixels by default, towards the start or the end of the element's direction",
      status: "holds",
      env: "browser",
      check: (env) => {
        const smooth = (left: number) => ({ left, behavior: "smooth" });
        const { element } = strip();
        const scroller = scrollerOn(env, element);
        const both = ({ scrollEnd, scrollStart }: Scroller) => {
          scrollEnd();
          scrollStart();
        };
        expect(scrollsAsked(env, element, () => both(scroller))).toEqual([
          smooth(200),
          smooth(-200),
        ]);
        const [amount, setAmount] = env.createSignal(50);
        const { element: rightToLeft } = strip({ rtl: true });
        const other = scrollerOn(env, rightToLeft, { scrollAmount: amount });
        expect(scrollsAsked(env, rightToLeft, () => both(other))).toEqual([
          smooth(-50),
          smooth(50),
        ]);
        setAmount(70);
        env.flush();
        expect(scrollsAsked(env, rightToLeft, other.scrollEnd)).toEqual([smooth(-70)]);
      },
    },
    {
      id: "createScroller.drag.moves-the-content",
      says: "moves the content with the mouse from the press to the release, prevents the default of each move, and is dragging in between",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = strip();
        const { isDragging } = scrollerOn(env, element);
        element.scrollLeft = 100;
        expect(mouse(element, "mousemove", 10).defaultPrevented).toBe(false);
        expect(element.scrollLeft).toBe(100);
        mouse(element, "mousedown", 150);
        env.flush();
        expect(isDragging()).toBe(true);
        expect(mouse(element, "mousemove", 90).defaultPrevented).toBe(true);
        expect(element.scrollLeft).toBe(160);
        mouse(element, "mousemove", 170);
        expect(element.scrollLeft).toBe(80);
        mouse(element, "mouseup", 170);
        env.flush();
        expect(isDragging()).toBe(false);
        mouse(element, "mousemove", 10);
        expect(element.scrollLeft).toBe(80);
      },
    },
    {
      id: "createScroller.drag.swallows-the-click-that-ends-it",
      says: "stops the click that ends a drag before it reaches what it is on, and lets the next one through",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, link } = strip();
        scrollerOn(env, element);
        const clicks = clicksOn(link);
        mouse(link, "mousedown", 100);
        mouse(link, "mousemove", 50);
        mouse(link, "mouseup", 50);
        expect(mouse(link, "click").defaultPrevented).toBe(true);
        expect(clicks).toEqual([]);
        mouse(link, "mousedown", 50);
        mouse(link, "mouseup", 50);
        expect(mouse(link, "click").defaultPrevented).toBe(false);
        expect(clicks.length).toBe(1);
      },
    },
    {
      id: "createScroller.drag.a-small-move-is-a-click",
      says: "lets the click through when the mouse moved by five pixels or less",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, link } = strip();
        scrollerOn(env, element);
        const clicks = clicksOn(link);
        for (const [to, reached] of [
          [105, 1],
          [95, 2],
          [106, 2],
          [94, 2],
        ]) {
          mouse(link, "mousedown", 100);
          mouse(link, "mousemove", to);
          mouse(link, "mouseup", to);
          mouse(link, "click");
          expect(clicks.length).toBe(reached);
        }
      },
    },
    {
      id: "createScroller.drag.ends-when-the-pointer-leaves",
      says: "ends the drag when the pointer leaves the element, and lets the click of the next press through",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, link } = strip();
        const { isDragging } = scrollerOn(env, element);
        const clicks = clicksOn(link);
        mouse(element, "mousedown", 100);
        mouse(element, "mousemove", 50);
        mouse(element, "mouseleave");
        env.flush();
        expect(isDragging()).toBe(false);
        mouse(link, "mousedown", 50);
        mouse(link, "mouseup", 50);
        mouse(link, "click");
        expect(clicks.length).toBe(1);
        mouse(element, "mouseleave");
        env.flush();
        expect(isDragging()).toBe(false);
      },
    },
    {
      id: "createScroller.drag.leaves-comes-back-and-lets-go",
      says: "still swallows the click when the pointer leaves during a drag, comes back and lets go inside",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, link } = strip();
        scrollerOn(env, element);
        const clicks = clicksOn(link);
        mouse(element, "mousedown", 100);
        mouse(element, "mousemove", 50);
        mouse(element, "mouseleave");
        mouse(element, "mouseup", 50);
        mouse(link, "click");
        expect(clicks).toEqual([]);
        mouse(link, "mousedown", 50);
        mouse(link, "mouseup", 50);
        mouse(link, "click");
        expect(clicks.length).toBe(1);
      },
    },
    {
      id: "createScroller.drag.a-later-click-goes-through",
      says: "lets a key open a card after a drag that no click ended: one let go of outside, or one of a button that clicks nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const ending of ["mouseleave", "mouseup"]) {
          const { element, link } = strip();
          scrollerOn(env, element);
          const clicks = clicksOn(link);
          mouse(link, "mousedown", 100);
          mouse(link, "mousemove", 50);
          mouse(element, ending, 50);
          link.focus();
          await env.keyboard("{Enter}");
          expect(clicks.length).toBe(1);
        }
      },
    },
    {
      id: "createScroller.drag.leaves-and-a-refused-press-follows",
      says: "lets the click of a press it refuses through, after a drag that was let go of outside",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [draggable, setDraggable] = env.createSignal(true);
        const { element, link } = strip();
        scrollerOn(env, element, { draggable });
        const clicks = clicksOn(link);
        mouse(link, "mousedown", 100);
        mouse(link, "mousemove", 50);
        mouse(element, "mouseleave");
        setDraggable(false);
        env.flush();
        mouse(link, "mousedown", 50);
        mouse(link, "mouseup", 50);
        mouse(link, "click");
        expect(clicks.length).toBe(1);
      },
    },
    {
      id: "createScroller.drag.keeps-the-browser-from-dragging",
      says: "keeps the browser from dragging a link or an image away while it drags, and lets it otherwise",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [draggable, setDraggable] = env.createSignal(true);
        const { element, link } = strip();
        scrollerOn(env, element, { draggable });
        const drag = () => {
          mouse(link, "mousedown", 100);
          const event = new DragEvent("dragstart", { bubbles: true, cancelable: true });
          link.dispatchEvent(event);
          mouse(link, "mouseup", 100);
          return event.defaultPrevented;
        };
        expect(drag()).toBe(true);
        setDraggable(false);
        env.flush();
        expect(drag()).toBe(false);
      },
    },
    {
      id: "createScroller.drag.not-draggable",
      says: "drags nothing when draggable is false at the press",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [draggable, setDraggable] = env.createSignal(false);
        const { element } = strip();
        const { isDragging } = scrollerOn(env, element, { draggable });
        mouse(element, "mousedown", 100);
        expect(mouse(element, "mousemove", 50).defaultPrevented).toBe(false);
        env.flush();
        expect([isDragging(), element.scrollLeft]).toEqual([false, 0]);
        setDraggable(true);
        env.flush();
        mouse(element, "mousedown", 100);
        mouse(element, "mousemove", 50);
        env.flush();
        expect([isDragging(), element.scrollLeft]).toEqual([true, 50]);
      },
    },
    {
      id: "createScroller.drag.selects-no-text",
      says: "keeps a drag from selecting text, writes no style, and leaves selection alone otherwise",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, link } = strip();
        const style = element.style.cssText;
        scrollerOn(env, element);
        const select = () => {
          const event = new Event("selectstart", { bubbles: true, cancelable: true });
          link.dispatchEvent(event);
          return event.defaultPrevented;
        };
        expect(select()).toBe(false);
        mouse(element, "mousedown", 100);
        expect([select(), element.style.cssText]).toEqual([true, style]);
        mouse(element, "mouseup", 100);
        expect(select()).toBe(false);
      },
    },
    {
      id: "createScroller.options.loading",
      says: "drags and scrolls by the defaults while draggable and scrollAmount are still loading, and by their values once they have loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const amount = Promise.withResolvers<number>();
        const drags = Promise.withResolvers<boolean>();
        const { element } = strip();
        const scroller = env.mount(() => {
          const scrollAmount = createMemo(() => amount.promise);
          const draggable = createMemo(() => drags.promise);
          return env.library.createScroller({ scrollAmount, draggable });
        });
        spread(element, scroller.dragHandlers);
        scroller.ref(element);
        env.flush();
        const press = () => {
          mouse(element, "mousedown", 100);
          env.flush();
          const dragging = scroller.isDragging();
          mouse(element, "mouseup", 100);
          return dragging;
        };
        expect([press(), scrollsAsked(env, element, scroller.scrollEnd)]).toEqual([
          true,
          [{ left: 200, behavior: "smooth" }],
        ]);
        amount.resolve(50);
        drags.resolve(false);
        await Promise.all([amount.promise, drags.promise]);
        env.flush();
        expect([press(), scrollsAsked(env, element, scroller.scrollEnd)]).toEqual([
          false,
          [{ left: 50, behavior: "smooth" }],
        ]);
      },
    },
    {
      id: "createScroller.lifecycle.dispose",
      says: "keeps its last values, scrolls nothing and swallows no click once its owner is disposed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, link } = strip();
        const scroller = scrollerOn(env, element);
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        const clicks = clicksOn(link);
        mouse(element, "mousedown", 100);
        mouse(element, "mousemove", 50);
        mouse(element, "mouseup", 50);
        env.unmount();
        env.flush();
        mouse(link, "click");
        expect([sidesOf(scroller), clicks.length]).toEqual([[false, true], 1]);
        expect(scrollsAsked(env, element, scroller.scrollEnd)).toEqual([]);
      },
    },
    {
      id: "createScroller.server.initial-values",
      says: "is false everywhere on the server, where its commands do nothing and no browser resource is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const scroller = env.library.createScroller();
          scroller.scrollStart();
          scroller.scrollEnd();
          see(scroller.canScrollStart(), scroller.canScrollEnd(), scroller.isDragging());
        });
        expect(read).toEqual({ touched: [], seen: [false, false, false] });
      },
    },
  ],
};
