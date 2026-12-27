import { ref as put } from "@solidjs/web";
import { type Accessor, createRoot, createSignal } from "solid-js";
import { describe, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { replaced } from "#/tests/support/replace.ts";
import type { BrowserValuePrimitive, ElementPrimitive } from "#/fixtures/primitive-kinds.ts";
import { maskedInputIn, startCase } from "#/fixtures/server-cases.ts";
import * as primitives from "#/src/index.ts";
import {
  attachmentsDuring,
  flush,
  mount,
  record,
  unmount,
} from "#/tests/support/browser-harness.ts";
import { observers } from "#/tests/support/browser-resources.ts";
import {
  box,
  button,
  controlFor,
  nextTask,
  press,
  settled,
  tab,
  witnessed,
} from "#/tests/support/dom.ts";

type Contracted = {
  ref: primitives.RefSetter<HTMLElement>;
  actsOn: (element: HTMLElement) => Promise<boolean>;
  read?: () => unknown;
};

type Reading = Contracted & Required<Pick<Contracted, "read">>;

type Contract<K extends ElementPrimitive> = {
  make: () => (tick: Accessor<number>) => K extends BrowserValuePrimitive ? Reading : Contracted;
  alreadyOn?: (element: HTMLElement) => Promise<unknown>;
  staysOnEach?: true;
};

const ping = "osechi-ping";

async function resizes(element: HTMLElement, width: () => number): Promise<boolean> {
  const expected = Math.round(element.getBoundingClientRect().width) + 7;
  const control = controlFor("ResizeObserver", element);
  const reports = control.seen.length;
  element.style.boxSizing = "border-box";
  element.style.width = `${expected}px`;
  await witnessed(control.seen, (seen) => seen.length > reports, "the resize");
  control.disconnect();
  await settled();
  return width() === expected;
}

function inView(seen: readonly IntersectionObserverEntry[]): boolean {
  return seen.at(-1)?.isIntersecting === true;
}

async function seesItLeave(element: HTMLElement, inside: () => boolean): Promise<boolean> {
  const control = controlFor("IntersectionObserver", element);
  await witnessed(control.seen, inView, "the element in view");
  const before = inside();
  element.hidden = true;
  await witnessed(control.seen, (seen) => !inView(seen), "the element leaving");
  const after = inside();
  element.hidden = false;
  await witnessed(control.seen, inView, "the element back in view");
  control.disconnect();
  return before && !after;
}

function sendMouse(element: HTMLElement, type: string, fromLeft: number): void {
  const { left, top } = element.getBoundingClientRect();
  (element.querySelector("button") ?? element).dispatchEvent(
    new MouseEvent(type, { bubbles: true, clientX: left + fromLeft, clientY: top + 1 }),
  );
  flush();
}

function dragged({
  ref,
  active,
}: {
  ref: primitives.RefSetter<Element>;
  active: () => boolean;
}): Reading {
  return {
    ref,
    actsOn: async (element) => {
      sendMouse(element, "mousedown", 1);
      const acted = active();
      sendMouse(element, "mouseup", 1);
      return acted;
    },
    read: active,
  };
}

function showsFullscreen(element: HTMLElement): () => void {
  const send = () => element.dispatchEvent(new Event("fullscreenchange", { bubbles: true }));
  const restore = replaced(document, "fullscreenElement", element);
  send();
  return () => {
    restore();
    send();
  };
}

async function pressesDuring(
  element: HTMLElement,
  events: { down: string; up: string; Event: typeof MouseEvent },
  pressed: () => boolean,
): Promise<boolean> {
  const init = { bubbles: true, cancelable: true, composed: true };
  const target = element.querySelector("button") ?? element;
  target.dispatchEvent(new events.Event(events.down, init));
  flush();
  const acted = pressed();
  target.dispatchEvent(new events.Event(events.up, init));
  flush();
  return acted;
}

const byMouse = { down: "mousedown", up: "mouseup", Event: MouseEvent };
const byPointer = { down: "pointerdown", up: "pointerup", Event: PointerEvent };

const contracts: { [K in ElementPrimitive]: Contract<K> } = {
  createClickOutside: {
    make: () => {
      const calls: string[] = [];
      return (tick) => ({
        ref: primitives.createClickOutside(
          () => calls.push("outside"),
          null,
          null,
          () => tick() >= 0,
        ),
        actsOn: async (element) => {
          calls.length = 0;
          await press(element);
          await press(box("elsewhere"));
          return calls.length === 1;
        },
      });
    },
  },
  createDrag: {
    make: () => (tick) => {
      const drag = primitives.createDrag<HTMLElement>(() => undefined, {
        threshold: () => (tick() >= 0 ? 0 : 4),
      });
      return {
        ref: drag.ref,
        actsOn: (element) => pressesDuring(element, byPointer, drag.active),
        read: drag.active,
      };
    },
  },
  createElementSize: {
    make: () => (tick) => {
      const size = primitives.createElementSize<HTMLElement>(() => ({
        box: tick() >= 0 ? "border-box" : "content-box",
      }));
      return {
        ref: size.ref,
        actsOn: (element) => resizes(element, size.width),
        read: () => [size.width(), size.height()],
      };
    },
  },
  createEventListener: {
    make: () => {
      const targets: (EventTarget | null)[] = [];
      return (tick) => ({
        ref: primitives.createEventListener(
          ping,
          (event) => targets.push(event.currentTarget),
          () => ({ passive: tick() >= 0 }),
        ),
        actsOn: async (element) => {
          targets.length = 0;
          element.dispatchEvent(new Event(ping));
          return targets.includes(element);
        },
      });
    },
    staysOnEach: true,
  },
  createFloatingWindow: {
    make: () => (tick) => {
      const floating = primitives.createFloatingWindow({
        constrainToViewport: () => tick() >= 0,
      });
      return {
        ref: floating.ref,
        actsOn: (element) => pressesDuring(element, byMouse, floating.isDragging),
        read: floating.isDragging,
      };
    },
  },
  createFocusTrap: {
    make: () => (tick) => ({
      ref: primitives.createFocusTrap(() => tick() >= 0),
      actsOn: async (element) => {
        await nextTask();
        const outside = button("outside");
        element.querySelector("button")?.focus();
        await tab();
        await nextTask();
        const held = element.contains(document.activeElement);
        outside.remove();
        return held;
      },
    }),
  },
  createFocusWithin: {
    make: () => () => {
      const within = primitives.createFocusWithin<HTMLElement>();
      return {
        ref: within.ref,
        actsOn: async (element) => {
          const outside = button("outside");
          outside.focus();
          const entered = record(element, "focusin", true);
          element.querySelector("button")?.focus();
          await witnessed(entered, (seen) => seen.length > 0, "the focusin");
          const acted = within.focused();
          outside.focus();
          outside.remove();
          return acted;
        },
        read: within.focused,
      };
    },
    alreadyOn: async (element) => {
      element.querySelector("button")?.focus();
      return true;
    },
  },
  createFullscreenElement: {
    make: () => () => {
      const screen = primitives.createFullscreenElement<HTMLElement>();
      return {
        ref: screen.ref,
        actsOn: async (element) => {
          const leave = showsFullscreen(element);
          await settled();
          const acted = screen.fullscreen();
          leave();
          await settled();
          return acted;
        },
        read: screen.fullscreen,
      };
    },
    alreadyOn: async (element) => {
      onTestFinished(showsFullscreen(element));
      return true;
    },
  },
  createHoldRepeatHandlers: {
    make: () => {
      const runs: number[] = [];
      return (tick) => ({
        ref: primitives.createHoldRepeatHandlers<HTMLElement>(() => runs.push(tick())).ref,
        actsOn: (element) => {
          runs.length = 0;
          return pressesDuring(element, byPointer, () => runs.length === 1);
        },
      });
    },
  },
  createHover: {
    make: () => () => {
      const hover = primitives.createHover<HTMLElement>();
      return {
        ref: hover.ref,
        actsOn: async (element) => {
          const away = box("away");
          await userEvent.hover(away);
          const entered = record(element, "mouseenter");
          await userEvent.hover(element);
          await witnessed(entered, (seen) => seen.length > 0, "the mouseenter");
          const acted = hover.hovered();
          await userEvent.hover(away);
          away.remove();
          return acted;
        },
        read: hover.hovered,
      };
    },
    alreadyOn: async (element) => {
      await userEvent.hover(element);
      return true;
    },
  },
  createInViewport: {
    make: () => () => {
      const viewport = primitives.createInViewport<HTMLElement>();
      return {
        ref: viewport.ref,
        actsOn: (element) => seesItLeave(element, viewport.inViewport),
        read: viewport.inViewport,
      };
    },
  },
  createIntersection: {
    make: () => (tick) => {
      const intersection = primitives.createIntersection<HTMLElement>(() => ({
        threshold: [0, tick() >= 0 ? 1 : 0.5],
      }));
      return {
        ref: intersection.ref,
        actsOn: (element) =>
          seesItLeave(
            element,
            () =>
              intersection.entry()?.target === element &&
              intersection.entry()?.isIntersecting === true,
          ),
        read: () => intersection.entry()?.isIntersecting ?? null,
      };
    },
  },
  createMask: {
    make: () => (tick) => {
      const mask = primitives.createMask({
        mask: () => (tick() >= 0 ? "99/99" : "99"),
        alwaysShowMask: true,
      });
      return {
        ref: (region) => mask.ref(maskedInputIn(region)),
        actsOn: async (region) => {
          const input = maskedInputIn(region);
          await userEvent.click(input);
          await userEvent.keyboard("1");
          const acted = input.value === "1_/__";
          await userEvent.keyboard("{Backspace}");
          button("elsewhere").focus();
          return acted;
        },
        read: () => [mask.value(), mask.rawValue(), mask.isComplete()],
      };
    },
  },
  createLongPress: {
    make: () => {
      const calls: string[] = [];
      return (tick) => ({
        ref: primitives.createLongPress(() => undefined, {
          threshold: () => 400 + tick(),
          onStart: () => calls.push("start"),
        }),
        actsOn: (element) => {
          calls.length = 0;
          return pressesDuring(element, byMouse, () => calls.length === 1);
        },
      });
    },
  },
  createMouse: {
    make: () => () => {
      const { ref, x, y } = primitives.createMouse<HTMLElement>();
      return {
        ref,
        actsOn: async (element) => {
          const before = [x(), y()];
          sendMouse(element, "mousemove", 7 + before[0]);
          return x() !== before[0];
        },
        read: () => [x(), y()],
      };
    },
  },
  createMove: {
    make: () => (tick) =>
      dragged(
        primitives.createMove(
          () => undefined,
          undefined,
          () => (tick() >= 0 ? "rtl" : "ltr"),
        ),
      ),
  },
  createMutationObserver: {
    make: () => {
      const targets: Node[] = [];
      return (tick) => ({
        ref: primitives.createMutationObserver(
          (records) => targets.push(...records.map(({ target }) => target)),
          () => ({ childList: tick() >= 0, attributeFilter: ["data-state"] }),
        ),
        actsOn: async (element) => {
          targets.length = 0;
          const control = controlFor("MutationObserver", element, { childList: true });
          element.append(document.createElement("span"));
          await witnessed(control.seen, (seen) => seen.length > 0, "the mutation");
          control.disconnect();
          return targets.includes(element);
        },
      });
    },
  },
  createRadialMove: {
    make: () => (tick) =>
      dragged(primitives.createRadialMove(() => undefined, { step: () => (tick() >= 0 ? 1 : 2) })),
  },
  createResizeObserver: {
    make: () => (tick) => {
      const [ref, rect] = primitives.createResizeObserver<HTMLElement>(() => ({
        box: tick() >= 0 ? "border-box" : "content-box",
      }));
      return {
        ref,
        actsOn: (element) => resizes(element, () => rect().width),
        read: rect,
      };
    },
  },
  createScrollIntoView: {
    make: () => () => {
      const hook = primitives.createScrollIntoView<HTMLElement>({ duration: 0 });
      return {
        ref: hook.targetRef,
        actsOn: async (element) => {
          const area = document.createElement("div");
          Object.assign(area.style, { height: "50px", overflow: "auto", position: "relative" });
          const spacers = [box("above", area), box("below", area)];
          for (const spacer of spacers) spacer.style.height = "2000px";
          const place = document.createComment("the element's place");
          element.replaceWith(place);
          spacers[0].after(element);
          document.body.append(area);
          hook.scrollableRef(area);
          flush();
          hook.scrollIntoView();
          const acted = Math.abs(area.scrollTop - element.offsetTop) < 1;
          place.replaceWith(element);
          area.remove();
          return acted;
        },
        read: hook.scrolling,
      };
    },
  },
  createScroller: {
    make: () => () => {
      const scroller = primitives.createScroller<HTMLElement>();
      return {
        ref: scroller.ref,
        actsOn: async (element) => {
          const press = new MouseEvent("mousedown", { clientX: 100 });
          const move = new MouseEvent("mousemove", { clientX: 40, buttons: 1 });
          const content = box("wide", element);
          Object.assign(element.style, { width: "100px", overflow: "auto" });
          content.style.width = "2000px";
          element.scrollLeft = 0;
          scroller.dragHandlers.onMouseDown(press);
          document.dispatchEvent(move);
          document.dispatchEvent(new MouseEvent("mouseup"));
          const acted = element.scrollLeft > 0;
          content.remove();
          element.removeAttribute("style");
          await settled();
          return acted;
        },
        read: () => [scroller.canScrollStart(), scroller.canScrollEnd(), scroller.isDragging()],
      };
    },
  },
  createTilt: {
    make: () => (tick) => {
      const { ref, roll, tilt, source } = primitives.createTilt<HTMLElement>({
        trackWindow: () => tick() < 0,
      });
      return {
        ref,
        actsOn: async (element) => {
          const before = tilt();
          sendMouse(element, "mousemove", tilt() < 0 ? 30 : 7);
          return tilt() !== before;
        },
        read: () => [roll(), tilt(), source()],
      };
    },
  },
  createSplitter: {
    make: () => (tick) => {
      const splitter = primitives.createSplitter<HTMLElement>({
        panels: () => [
          { defaultSize: "240px", min: tick() >= 0 ? "40px" : "50px" },
          { defaultSize: 100 },
        ],
      });
      return {
        ref: splitter.ref,
        actsOn: (element) =>
          resizes(element, () => splitter.getHandleProps({ index: 0 })["aria-valuemax"]),
        read: splitter.sizes,
      };
    },
  },
};

function element(label: string): HTMLElement {
  const region = box(label);
  button(`${label} stop`, region);
  return region;
}

function initialOf(name: ElementPrimitive): unknown {
  return createRoot((dispose) => {
    const expected = startCase(name, primitives).value?.expected;
    dispose();
    return expected;
  });
}

describe.each(Object.keys(contracts) as ElementPrimitive[])("%s", (name) => {
  const contract: Contract<ElementPrimitive> = contracts[name];

  function mounted() {
    const create = contract.make();
    const [tick, setTick] = createSignal(0);
    const contracted = mount(() => create(tick));
    return { ...contracted, setTick };
  }

  test("nothing is attached before the ref receives an element", async () => {
    const { result, listened, observed } = await attachmentsDuring(mounted);

    expect([listened, observed]).toEqual([[], []]);
    expect(await result.actsOn(element("first"))).toBe(false);
  });

  test(
    contract.staysOnEach
      ? "the attachment is added to each element a branch gives the ref, and stays on the ones before"
      : "the attachment moves to each element the ref receives, and right after a move no value describes the old element",
    { tags: ["rule:element-primitive-returns-value"] },
    async () => {
      const { ref, actsOn, read } = mounted();
      const first = element("first");
      const second = element("second");
      const branchGives = (given: HTMLElement) =>
        createRoot(() => put(() => () => ref(given), given));

      branchGives(first);
      flush();
      const onFirst = await actsOn(first);
      branchGives(second);
      flush();
      const afterTheMove = read?.();
      expect([onFirst, await actsOn(first), await actsOn(second)]).toEqual([
        true,
        contract.staysOnEach === true,
        true,
      ]);
      expect(afterTheMove).toEqual(initialOf(name));
    },
  );

  test.runIf(contract.alreadyOn)(
    "a ref put on an element already in the state it reports reads it at once",
    async () => {
      const { ref, read } = mounted();
      const first = element("first");
      const expected = await contract.alreadyOn?.(first);

      ref(first);
      flush();
      expect(read?.()).toEqual(expected);
    },
  );

  test("with every observer class missing, it attaches without a throw and a value keeps its initial value", async () => {
    await userEvent.hover(box("away"));
    const restores = observers.map((observer) => replaced(window, observer, undefined));
    try {
      const { ref, read } = mounted();
      ref(element("first"));
      flush();
      await settled();

      expect(read?.()).toEqual(initialOf(name));
    } finally {
      for (const restore of restores) restore();
    }
  });

  test("the attachment is removed when the owner is disposed", async () => {
    const { ref, actsOn } = mounted();
    const first = element("first");
    ref(first);
    flush();

    unmount();
    expect(await actsOn(first)).toBe(false);
  });

  test("after its owner is disposed, the ref records nothing", async () => {
    const { ref, actsOn } = mounted();
    const first = element("first");

    unmount();
    ref(first);
    flush();
    expect(await actsOn(first)).toBe(false);
  });

  test("a config equal by value, or the same element again, keeps the attachment", async () => {
    const { ref, actsOn, setTick } = mounted();
    const first = element("first");
    ref(first);
    flush();

    const { listened, observed, removed } = await attachmentsDuring(() => {
      setTick(1);
      flush();
      ref(first);
      flush();
      setTick(2);
      flush();
    });
    expect([listened, observed, removed]).toEqual([[], [], []]);
    expect(await actsOn(first)).toBe(true);
  });

  test(
    "a child that stops the propagation of every event type the primitive listens to changes nothing it reads",
    { tags: ["rule:element-primitive-mapped-type"] },
    async () => {
      const first = element("first");
      const { result, listened } = await attachmentsDuring(() => {
        const contracted = mounted();
        contracted.ref(first);
        flush();
        return contracted;
      });
      const child = first.querySelector("button");
      for (const type of new Set(listened)) {
        child?.addEventListener(type, (event) => event.stopPropagation());
      }

      expect(await result.actsOn(first)).toBe(true);
    },
  );
});
