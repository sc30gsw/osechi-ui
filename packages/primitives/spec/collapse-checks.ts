import { createEffect } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveEntry } from "#/spec/format.ts";
import type { CollapseOptions, CollapsePropsInput, CollapseReturn } from "#/src/types.ts";

type Maker = (options: CollapseOptions) => CollapseReturn;

type Axis = "height" | "width";
type Placed = { axis: Axis; size?: number; input?: CollapsePropsInput };

const contentSize = 120;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

function attachPanel(
  make: Maker,
  options: CollapseOptions,
  mount: PrimitiveBrowserEnv["mount"],
  { axis, size = contentSize, input }: Placed,
): { collapse: CollapseReturn; panel: HTMLElement } {
  const panel = document.createElement("div");
  const content = document.createElement("div");
  content.style.cssText = `width: ${contentSize}px; height: ${contentSize}px;`;
  content.style[axis] = `${size}px`;
  panel.append(content);
  document.body.append(panel);
  const { collapse } = mount(() => {
    const created = make(options);
    createEffect(
      () => created.getCollapseProps(input),
      ({ ref, style }) => {
        ref(panel);
        panel.removeAttribute("style");
        for (const [name, value] of Object.entries(style)) {
          panel.style.setProperty(name, String(value));
        }
      },
    );
    return { collapse: created };
  });
  const { onTransitionEnd, onTransitionCancel } = collapse.getCollapseProps(input);
  panel.addEventListener("transitionend", onTransitionEnd);
  panel.addEventListener("transitioncancel", onTransitionCancel);
  return { collapse, panel };
}

function togglePanel(
  make: Maker,
  initially: boolean,
  options: Omit<CollapseOptions, "expanded" | "onTransitionEnd">,
  { mount, flush, createSignal }: Pick<PrimitiveBrowserEnv, "mount" | "flush" | "createSignal">,
  placed: Placed,
) {
  const ends: string[] = [];
  const [expanded, setExpanded] = createSignal(initially);
  const { collapse, panel } = attachPanel(
    make,
    { ...options, expanded, onTransitionEnd: () => ends.push(collapse.state()) },
    mount,
    placed,
  );
  const toggle = (next: boolean) => {
    setExpanded(next);
    flush();
  };
  return { collapse, panel, ends, toggle };
}

async function runningTransition(
  panel: HTMLElement,
  axis: Axis,
  engineWait: { readonly timeout: number },
): Promise<Animation> {
  const running = () =>
    panel
      .getAnimations()
      .find((item) => "transitionProperty" in item && item.transitionProperty === axis);
  await expect.poll(running, engineWait).toBeDefined();
  const transition = running();
  if (transition === undefined) throw new Error(`No ${axis} transition runs.`);
  return transition;
}

export function collapseSpecEntries(
  prefix: string,
  axis: Axis,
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
        expect(openProps["aria-hidden"]).toBe("false");
        expect(openProps.inert).toBe(false);
        expect(openProps.style[axis]).toBeUndefined();
        unmount();
        const closed = mount(() => make({ expanded: false }));
        const closedProps = closed.getCollapseProps();
        expect(closed.state()).toBe("exited");
        expect(closedProps["aria-hidden"]).toBe("true");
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
        attachPanel(make, { expanded, onTransitionStart: () => calls.push(1) }, mount, { axis });
        expect(calls).toEqual([]);
        setExpanded(true);
        flush();
        expect(calls).toHaveLength(1);
        unmount();
        const zeroCalls: number[] = [];
        const [zeroExpanded, setZeroExpanded] = createSignal(false);
        attachPanel(
          make,
          {
            expanded: zeroExpanded,
            transitionDuration: 0,
            onTransitionStart: () => zeroCalls.push(1),
          },
          mount,
          { axis },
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
      check: async (env) => {
        const { library, engineWait } = env;
        const { panel, ends, toggle } = togglePanel(
          pick(library),
          false,
          { transitionDuration: 200 },
          env,
          { axis, size: 0, input: { style: { width: "fit-content" } } },
        );
        toggle(true);
        await expect.poll(() => ends, engineWait).toEqual(["entered"]);
        expect(panel.style.display).toBe("");
        toggle(false);
        await expect.poll(() => ends, engineWait).toEqual(["entered", "exited"]);
        expect(panel.style.display).toBe("none");
      },
    },
    {
      id: `${prefix}.transition.measured-and-transitionend`,
      says: "moves the size between 0 and the measured content size with a CSS transition, both ways, and settles on its transitionend",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { library, flush, engineWait } = env;
        const { collapse, panel, ends, toggle } = togglePanel(
          pick(library),
          false,
          { transitionDuration: 5000, transitionTimingFunction: "linear" },
          env,
          { axis },
        );
        toggle(true);
        const opening = await runningTransition(panel, axis, engineWait);
        expect(collapse.state()).toBe("entering");
        expect(panel.style[axis]).toBe(`${contentSize}px`);
        expect(panel.style.transition).toContain(`${axis} 5000ms linear`);
        expect([panel.style.boxSizing, panel.style.willChange]).toEqual(["border-box", axis]);
        const otherAxis = axis === "height" ? "width" : "height";
        panel.dispatchEvent(new TransitionEvent("transitionend", { propertyName: otherAxis }));
        flush();
        expect(ends).toEqual([]);
        opening.finish();
        await expect.poll(() => ends, engineWait).toEqual(["entered"]);
        expect(panel.style[axis]).toBe("");
        toggle(false);
        const closing = await runningTransition(panel, axis, engineWait);
        expect([collapse.state(), panel.style.display]).toEqual(["exiting", ""]);
        closing.finish();
        await expect.poll(() => ends, engineWait).toEqual(["entered", "exited"]);
        expect(panel.style.display).toBe("none");
      },
    },
    {
      id: `${prefix}.transition.settles-without-css-transition`,
      says: "settles and calls onTransitionEnd once when no transition runs: with a transitionDuration of 0, and when the size it writes starts none",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { engineWait, unmount } = env;
        for (const { transitionDuration, toggles, settled } of [
          { transitionDuration: 0, toggles: [true], settled: "entered" },
          { transitionDuration: 0, toggles: [true, false], settled: "exited" },
          { transitionDuration: 200, toggles: [true, false], settled: "exited" },
          { transitionDuration: 200, toggles: [false, true], settled: "entered" },
        ]) {
          const { panel, ends, toggle } = togglePanel(
            pick(env.library),
            toggles[0] === false,
            { transitionDuration },
            env,
            { axis },
          );
          for (const next of toggles) toggle(next);
          await expect.poll(() => ends, engineWait).toEqual([settled]);
          expect(panel.style.transition).toBe("");
          unmount();
        }
      },
    },
    {
      id: `${prefix}.transition.settles-when-cut-off`,
      says: "settles where expanded says and calls onTransitionEnd once when the CSS transition of its size is cancelled, and when expanded changes before a panel mounts",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { library, mount, flush, createSignal, engineWait } = env;
        const [expanded, setExpanded] = createSignal(false);
        const unmounted = mount(() => pick(library)({ expanded }));
        setExpanded(true);
        flush();
        expect(unmounted.state()).toBe("entered");
        const { panel, ends, toggle } = togglePanel(
          pick(library),
          false,
          { transitionDuration: 5000 },
          env,
          { axis },
        );
        const cancelMidway = async () => {
          const transition = await runningTransition(panel, axis, engineWait);
          await nextFrame();
          await nextFrame();
          transition.cancel();
        };
        toggle(true);
        await cancelMidway();
        await expect.poll(() => ends, engineWait).toEqual(["entered"]);
        expect(panel.style[axis]).toBe("");
        toggle(false);
        await cancelMidway();
        await expect.poll(() => ends, engineWait).toEqual(["entered", "exited"]);
        expect(panel.style.display).toBe("none");
      },
    },
    {
      id: `${prefix}.rest.live-keep-mounted`,
      says: "a panel at rest in exited follows keepMounted as it changes",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { library, createSignal, flush, engineWait } = env;
        const [keepMounted, setKeepMounted] = createSignal(false);
        const { panel, ends, toggle } = togglePanel(
          pick(library),
          true,
          { keepMounted, transitionDuration: 0 },
          env,
          { axis },
        );
        toggle(false);
        await expect.poll(() => ends, engineWait).toEqual(["exited"]);
        expect(panel.style.display).toBe("none");
        setKeepMounted(true);
        flush();
        expect([panel.style.display, panel.style[axis]]).toEqual(["", "0px"]);
      },
    },
    {
      id: `${prefix}.props.consumer-ref-once`,
      says: "calls the consumer's ref once for the element, however often its props are read again",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const refs: HTMLElement[] = [];
        const read = { ref: (element: HTMLElement) => refs.push(element) };
        const collapse = mount(() => pick(library)({ expanded: true }));
        const first = document.createElement("div");
        const second = document.createElement("div");
        for (const element of [first, first, second]) collapse.getCollapseProps(read).ref(element);
        expect(refs).toEqual([first, second]);
      },
    },
    {
      id: `${prefix}.transition.supersede-and-dispose`,
      says: "ignores frames superseded by a newer toggle or aborted by owner disposal",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { library, unmount, engineWait } = env;
        const { ends, toggle } = togglePanel(pick(library), false, { transitionDuration: 0 }, env, {
          axis,
        });
        toggle(true);
        toggle(false);
        await expect.poll(() => ends, engineWait).toEqual(["exited"]);
        toggle(true);
        unmount();
        await nextFrame();
        await nextFrame();
        expect(ends).toEqual(["exited"]);
      },
    },
    {
      id: `${prefix}.server.no-browser-read`,
      says: "returns state accessor and getCollapseProps without reading browser globals during server rendering",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const make = pick(library);
        const result = { state: "", hidden: "", hasProps: false };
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
        expect(result).toEqual({ state: "exited", hidden: "true", hasProps: true });
      },
    },
  ];
}
