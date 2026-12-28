import { createMemo } from "solid-js";
import { expect } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { ScrollerOptions, ScrollerState } from "#/src/index.ts";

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

function mouse(target: Element, type: string, x = 0, init: MouseEventInit = {}): MouseEvent {
  const event = new MouseEvent(type, {
    bubbles: type !== "mouseleave",
    cancelable: true,
    clientX: x,
    buttons: type === "mousemove" ? 1 : 0,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

function startsNativeDrag(target: Element): DragEvent {
  const event = new DragEvent("dragstart", { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function selects(target: Element): boolean {
  const event = new Event("selectstart", { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return !event.defaultPrevented;
}

function scrollerOn(
  { library, mount, flush }: PrimitiveBrowserEnv,
  element: HTMLElement,
  options?: ScrollerOptions,
) {
  const scroller = mount(() => library.createScroller(options));
  element.addEventListener("mousedown", scroller.dragHandlers.onMouseDown);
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
        const fits = strip({ content: 100 }).element;
        const all = scrollerOn(env, fits);
        const scrolls = env.record(fits, "scroll");
        fits.dispatchEvent(new Event("scroll"));
        await env.witnessed(scrolls, (seen) => seen.length > 0, "the scroll");
        env.flush();
        expect(sidesOf(all)).toEqual([false, false]);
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
      says: "follows a change of the element's size and of the size of any of its children",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, content } = strip();
        const scroller = scrollerOn(env, element);
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        element.style.width = `${contentWidth}px`;
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, false]);
        const second = content.cloneNode() as HTMLElement;
        second.style.width = "10px";
        element.append(second);
        second.style.width = `${contentWidth * 2}px`;
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        second.style.width = "10px";
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, false]);
      },
    },
    {
      id: "createScroller.sides.follow-content-that-arrives",
      says: "follows content that is added later, at any depth, and the size of a child that came with it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, content } = strip({ content: 100 });
        const scroller = scrollerOn(env, element);
        const arrived = strip().content;
        content.replaceWith(arrived);
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        arrived.style.width = "100px";
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, false]);
        arrived.append(strip().content);
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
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
        const move = mouse(document.body, "mousemove", 90);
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
      id: "createScroller.callback.each-change",
      says: "calls onScrollStateChange with both sides when they differ from the ones last told, and not for a scroll that changes neither or for a first element whose content all fits",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element } = strip();
        const told: ScrollerState[] = [];
        const onScrollStateChange = (state: ScrollerState) => told.push(state);
        const scroller = scrollerOn(env, element, { onScrollStateChange });
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([false, true]);
        element.dispatchEvent(new Event("scroll"));
        element.scrollLeft = 300;
        await expect.poll(() => sidesOf(scroller), env.engineWait).toEqual([true, true]);
        element.scrollLeft = 310;
        element.dispatchEvent(new Event("scroll"));
        const fits = strip({ content: 100 }).element;
        scrollerOn(env, fits, { onScrollStateChange });
        fits.dispatchEvent(new Event("scroll"));
        expect(told).toEqual([
          { canScrollStart: false, canScrollEnd: true },
          { canScrollStart: true, canScrollEnd: true },
        ]);
        scroller.ref(fits);
        env.flush();
        await expect
          .poll(() => told.at(-1), env.engineWait)
          .toEqual({ canScrollStart: false, canScrollEnd: false });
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
      id: "createScroller.command.reduced-motion",
      says: "scrolls at once, unless the page's own style says otherwise, for a user who prefers reduced motion",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = strip();
        const { scrollEnd } = scrollerOn(env, element);
        const restore = env.replaced(window, "matchMedia", ((query: string) => ({
          matches: query === "(prefers-reduced-motion: reduce)",
        })) as Window["matchMedia"]);
        try {
          expect(scrollsAsked(env, element, scrollEnd)).toEqual([{ left: 200, behavior: "auto" }]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createScroller.drag.moves-the-content",
      says: "moves the content with the mouse from the press of the primary button to its release, prevents the default of each move, and is dragging in between",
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
      says: "stops the click that ends a drag before it reaches what it is on, inside or outside, and lets the next one through",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, link } = strip();
        scrollerOn(env, element);
        const outside = document.createElement("button");
        document.body.append(outside);
        for (const [target, end] of [
          [link, link],
          [outside, document.body],
        ] as const) {
          const clicks = clicksOn(target);
          mouse(link, "mousedown", 100);
          mouse(link, "mousemove", 50);
          mouse(end, "mouseup", 50);
          expect(mouse(target, "click").defaultPrevented).toBe(true);
          expect(clicks).toEqual([]);
          await new Promise((resolve) => setTimeout(resolve, 0));
          mouse(link, "mousedown", 50);
          mouse(end, "mouseup", 50);
          expect(mouse(target, "click").defaultPrevented).toBe(false);
          expect(clicks.length).toBe(1);
        }
      },
    },
    {
      id: "createScroller.drag.a-small-move-is-a-click",
      says: "lets the click through when the mouse moved by five pixels or less",
      status: "holds",
      env: "browser",
      check: async (env) => {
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
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      },
    },
    {
      id: "createScroller.drag.goes-on-outside",
      says: "goes on when the pointer leaves the element, moves the content from there, and ends at a release anywhere, whatever the page does with that event",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = strip();
        const { isDragging } = scrollerOn(env, element);
        const outside = document.createElement("div");
        document.body.append(outside);
        outside.addEventListener("mouseup", (event) => event.stopPropagation());
        mouse(element, "mousedown", 100);
        mouse(element, "mousemove", 80);
        mouse(element, "mouseleave");
        expect(mouse(outside, "mousemove", 0).defaultPrevented).toBe(true);
        env.flush();
        expect([isDragging(), element.scrollLeft]).toEqual([true, 100]);
        mouse(outside, "mouseup", 0);
        mouse(outside, "mousemove", -100);
        env.flush();
        expect([isDragging(), element.scrollLeft]).toEqual([false, 100]);
      },
    },
    {
      id: "createScroller.drag.primary-button",
      says: "drags with the primary button alone, and leaves a drag that runs as it is when another goes down and up",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = strip();
        const { isDragging } = scrollerOn(env, element);
        mouse(element, "mousedown", 100, { button: 2 });
        mouse(element, "mousemove", 50);
        env.flush();
        expect([isDragging(), element.scrollLeft]).toEqual([false, 0]);
        mouse(element, "mousedown", 100);
        mouse(element, "mousedown", 60, { button: 2 });
        mouse(element, "mouseup", 60, { button: 2 });
        mouse(element, "mousemove", 50);
        env.flush();
        expect([isDragging(), element.scrollLeft]).toEqual([true, 50]);
      },
    },
    {
      id: "createScroller.drag.a-release-it-did-not-hear",
      says: "ends the drag, and swallows no click, at a move with the button up and when the window loses focus",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, link } = strip();
        const { isDragging } = scrollerOn(env, element);
        const clicks = clicksOn(link);
        const endings = [
          () => mouse(element, "mousemove", 20, { buttons: 0 }),
          () => window.dispatchEvent(new FocusEvent("blur")),
        ];
        for (const [index, ending] of endings.entries()) {
          element.scrollLeft = 0;
          mouse(link, "mousedown", 100);
          mouse(link, "mousemove", 50);
          ending();
          env.flush();
          expect([isDragging(), element.scrollLeft]).toEqual([false, 50]);
          mouse(element, "mousemove", 0);
          mouse(element, "mouseup", 0);
          mouse(link, "click");
          expect([element.scrollLeft, clicks.length]).toEqual([50, index + 1]);
        }
      },
    },
    {
      id: "createScroller.drag.a-press-right-after-goes-through",
      says: "lets the click of a key or of a mouse button through when it goes down right after the release of a drag, before any timer runs",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, link } = strip();
        scrollerOn(env, element);
        const clicks = clicksOn(link);
        const presses = [
          () => link.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })),
          () => {
            mouse(link, "mousedown", 50);
            mouse(link, "mouseup", 50);
          },
        ];
        for (const [index, press] of presses.entries()) {
          mouse(link, "mousedown", 100);
          mouse(link, "mousemove", 50);
          mouse(document.body, "mouseup", 50);
          press();
          mouse(link, "click");
          expect(clicks.length).toBe(index + 1);
        }
      },
    },
    {
      id: "createScroller.drag.a-later-click-goes-through",
      says: "lets code and a key open a card after a drag that no click ended: one let go of outside, or one of a button that clicks nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const inside of [false, true]) {
          const { element, link } = strip();
          scrollerOn(env, element);
          const clicks = clicksOn(link);
          mouse(link, "mousedown", 100);
          mouse(link, "mousemove", 50);
          mouse(inside ? element : document.body, "mouseup", 50);
          await new Promise((resolve) => setTimeout(resolve, 0));
          link.click();
          link.focus();
          await env.keyboard("{Enter}");
          expect(clicks.length).toBe(2);
        }
      },
    },
    {
      id: "createScroller.drag.gives-way-to-the-browser",
      says: "ends when the browser starts its own drag of what was pressed, and keeps it from dragging anything else while it drags",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, link } = strip();
        const { isDragging } = scrollerOn(env, element);
        const icon = document.createElement("span");
        link.append(icon);
        mouse(icon, "mousedown", 100);
        mouse(icon, "mousemove", 96);
        expect(startsNativeDrag(link).defaultPrevented).toBe(false);
        env.flush();
        mouse(icon, "mousemove", 40);
        expect([isDragging(), element.scrollLeft, selects(link)]).toEqual([false, 4, true]);
        mouse(element, "mousedown", 100);
        expect(startsNativeDrag(link).defaultPrevented).toBe(true);
        env.flush();
        expect(isDragging()).toBe(true);
        mouse(element, "mouseup", 100);
        expect(startsNativeDrag(link).defaultPrevented).toBe(false);
        const card = document.createElement("div");
        element.replaceWith(card);
        card.append(element);
        mouse(link, "mousedown", 100);
        expect(startsNativeDrag(card).defaultPrevented).toBe(false);
        env.flush();
        expect(isDragging()).toBe(false);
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
        expect(selects(link)).toBe(true);
        mouse(element, "mousedown", 100);
        expect([selects(link), selects(document.body), element.style.cssText]).toEqual([
          false,
          false,
          style,
        ]);
        mouse(element, "mouseup", 100);
        expect(selects(link)).toBe(true);
      },
    },
    {
      id: "createScroller.drag.selection-in-a-shadow-root",
      says: "keeps a drag from selecting text, and the browser from dragging what was not pressed, in an open shadow root around the element and in one inside it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, link } = strip();
        const host = document.createElement("div");
        document.body.append(host);
        host.attachShadow({ mode: "open" }).append(element);
        const text = document.createElement("p");
        const card = document.createElement("div");
        const unpressed = document.createElement("p");
        card.attachShadow({ mode: "open" }).append(text, unpressed);
        link.after(card);
        const { isDragging } = scrollerOn(env, element);
        text.dispatchEvent(
          new MouseEvent("mousedown", { bubbles: true, cancelable: true, composed: true }),
        );
        expect([selects(text), selects(link)]).toEqual([false, false]);
        for (const other of [link, unpressed]) {
          const start = new DragEvent("dragstart", {
            bubbles: true,
            cancelable: true,
            composed: true,
          });
          other.dispatchEvent(start);
          env.flush();
          expect([start.defaultPrevented, isDragging()]).toEqual([true, true]);
        }
        mouse(document.body, "mouseup");
        expect([selects(text), selects(link)]).toEqual([true, true]);
      },
    },
    {
      id: "createScroller.drag.in-another-document",
      says: "swallows the click of a drag, and ends one at a lost focus, in the window of the element's own document",
      status: "holds",
      env: "browser",
      check: (env) => {
        const frame = document.createElement("iframe");
        document.body.append(frame);
        const { contentDocument: page, contentWindow: view } = frame;
        if (!page || !view) throw new Error("the frame has no document.");
        const { element, link } = strip();
        page.body.append(element);
        const { isDragging } = scrollerOn(env, element);
        const clicks = clicksOn(link);
        mouse(link, "mousedown", 100);
        mouse(page.body, "mousemove", 50);
        mouse(page.body, "mouseup", 50);
        mouse(link, "click");
        expect(clicks).toEqual([]);
        mouse(link, "mousedown", 100);
        view.dispatchEvent(new FocusEvent("blur"));
        env.flush();
        expect(isDragging()).toBe(false);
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
        element.addEventListener("mousedown", scroller.dragHandlers.onMouseDown);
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
