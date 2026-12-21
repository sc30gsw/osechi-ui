import { expect } from "vite-plus/test";
import type { PrimitiveEntry } from "#/spec/format.ts";
import type { CollapseOptions, CollapseReturn } from "#/src/types.ts";

type Maker = (options: CollapseOptions) => CollapseReturn;

export function nextFrames(count = 2): Promise<void> {
  return new Promise((resolve) => {
    const step = (remaining: number) => {
      if (remaining <= 0) {
        resolve();
        return;
      }
      requestAnimationFrame(() => step(remaining - 1));
    };
    step(count);
  });
}

export function attachPanel(
  maker: Maker,
  options: CollapseOptions,
  mount: <T>(setup: () => T) => T,
  size: { axis: "height" | "width"; value?: number },
): { collapse: CollapseReturn; element: HTMLDivElement } {
  const element = document.createElement("div");
  if (size.value !== undefined) {
    Object.defineProperty(element, size.axis === "height" ? "scrollHeight" : "scrollWidth", {
      configurable: true,
      get: () => size.value,
    });
  }
  document.body.append(element);
  const collapse = mount(() => maker(options));
  collapse.getCollapseProps().ref(element);
  return { collapse, element };
}

export function collapseSpecEntries(
  prefix: string,
  axis: "height" | "width",
  pick: (library: { createCollapse: Maker; createHorizontalCollapse: Maker }) => Maker,
): readonly PrimitiveEntry[] {
  return [
    {
      id: `${prefix}.initial.state-and-styles`,
      says: "starts entered with open styles when expanded is true and exited with hidden styles when false",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount }) => {
        const make = pick(library);
        const open = mount(() => make({ expanded: true }));
        const openProps = open.getCollapseProps();
        expect(open.state()).toBe("entered");
        expect(openProps["aria-hidden"]).toBe(false);
        expect(openProps.inert).toBe(false);
        expect(openProps.style[axis]).toBeUndefined();
        unmount();
        const closed = mount(() => make({ expanded: false }));
        const closedProps = closed.getCollapseProps();
        expect(closed.state()).toBe("exited");
        expect(closedProps["aria-hidden"]).toBe(true);
        expect(closedProps.inert).toBe(true);
        expect(closedProps.style[axis]).toBe(0);
        expect(closedProps.style.display).toBe("none");
        unmount();
        const kept = mount(() => make({ expanded: false, keepMounted: true }));
        expect(kept.getCollapseProps().style.display).toBeUndefined();
      },
    },
    {
      id: `${prefix}.transition.start-callback`,
      says: "calls onTransitionStart when expanded changes and skips it when transitionDuration is 0",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal, unmount }) => {
        const make = pick(library);
        const calls: number[] = [];
        const [expanded, setExpanded] = createSignal(false);
        const { collapse } = {
          collapse: mount(() => make({ expanded, onTransitionStart: () => calls.push(1) })),
        };
        expect(calls).toEqual([]);
        const el = document.createElement("div");
        collapse.getCollapseProps().ref(el);
        setExpanded(true);
        flush();
        expect(calls).toHaveLength(1);
        unmount();
        const zeroCalls: number[] = [];
        const [zeroExpanded, setZeroExpanded] = createSignal(false);
        mount(() =>
          make({
            expanded: zeroExpanded,
            transitionDuration: 0,
            onTransitionStart: () => zeroCalls.push(1),
          }),
        );
        setZeroExpanded(true);
        flush();
        expect(zeroCalls).toEqual([]);
      },
    },
    {
      id: `${prefix}.transition.unmeasured-settles-immediately`,
      says: "settles into entered or exited immediately and fires onTransitionEnd when element size is 0",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const make = pick(library);
        const ends: string[] = [];
        const [expanded, setExpanded] = createSignal(false);
        const { collapse } = attachPanel(
          make,
          { expanded, transitionDuration: 200, onTransitionEnd: () => ends.push(collapse.state()) },
          mount,
          { axis, value: 0 },
        );
        setExpanded(true);
        flush();
        await nextFrames(3);
        expect(collapse.state()).toBe("entered");
        expect(collapse.getCollapseProps().style[axis]).toBeUndefined();
        setExpanded(false);
        flush();
        await nextFrames(3);
        expect(collapse.state()).toBe("exited");
        expect(collapse.getCollapseProps().style[axis]).toBe(0);
        expect(ends).toEqual(["entered", "exited"]);
      },
    },
    {
      id: `${prefix}.transition.measured-and-transitionend`,
      says: "measures positive content size, applies axis transition style, and settles on matching transitionend",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const make = pick(library);
        const ends: number[] = [];
        const [expanded, setExpanded] = createSignal(false);
        const { collapse, element } = attachPanel(
          make,
          {
            expanded,
            transitionDuration: 180,
            transitionTimingFunction: "linear",
            onTransitionEnd: () => ends.push(1),
          },
          mount,
          { axis, value: 120 },
        );
        setExpanded(true);
        flush();
        await nextFrames(3);
        const expanding = collapse.getCollapseProps();
        expect(collapse.state()).toBe("entering");
        expect(expanding.style[axis]).toBe("120px");
        expect(String(expanding.style.transition)).toContain(`${axis} 180ms linear`);
        const otherAxis = axis === "height" ? "width" : "height";
        const ignored = new Event("transitionend") as TransitionEvent;
        Object.defineProperties(ignored, {
          target: { value: element },
          propertyName: { value: otherAxis },
        });
        expanding.onTransitionEnd(ignored);
        expect(collapse.state()).toBe("entering");
        const matched = new Event("transitionend") as TransitionEvent;
        Object.defineProperties(matched, {
          target: { value: element },
          propertyName: { value: axis },
        });
        expanding.onTransitionEnd(matched);
        expect(collapse.state()).toBe("entered");
        expect(collapse.getCollapseProps().style[axis]).toBeUndefined();
        expect(ends).toHaveLength(1);
      },
    },
    {
      id: `${prefix}.transition.supersede-and-dispose`,
      says: "ignores frames superseded by a newer toggle or aborted by owner disposal",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, unmount, createSignal }) => {
        const make = pick(library);
        const ends: number[] = [];
        const [expanded, setExpanded] = createSignal(false);
        const { collapse } = attachPanel(
          make,
          { expanded, transitionDuration: 200, onTransitionEnd: () => ends.push(1) },
          mount,
          { axis, value: 0 },
        );
        setExpanded(true);
        flush();
        setExpanded(false);
        flush();
        await nextFrames(3);
        expect(collapse.state()).toBe("exited");
        expect(ends).toHaveLength(1);
        setExpanded(true);
        flush();
        unmount();
        await nextFrames(3);
        expect(ends).toHaveLength(1);
      },
    },
    {
      id: `${prefix}.server.no-browser-read`,
      says: "returns state accessor and getCollapseProps without reading browser globals during server rendering",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const make = pick(library);
        const result = { state: "", hidden: false, hasProps: false };
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const collapse = make({ expanded: false });
            const props = collapse.getCollapseProps();
            result.state = collapse.state();
            result.hidden = props["aria-hidden"];
            result.hasProps = typeof collapse.getCollapseProps === "function";
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(result).toEqual({ state: "exited", hidden: true, hasProps: true });
      },
    },
  ];
}
