import { insert, render } from "@solidjs/web";
import {
  createComponent,
  createEffect,
  createMemo,
  Loading,
  NotReadyError,
  onCleanup,
} from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { heldUpdates, pageThatWaits } from "#/spec/loading.ts";
import { tellingCalls } from "#/spec/splitter-calls.ts";
import type {
  SplitterHandleProps,
  SplitterOptions,
  SplitterPanel,
  SplitterPaneSize,
  SplitterReturn,
} from "#/src/types.ts";

type Splitter = SplitterReturn<HTMLElement>;
type Setup = { size?: number; hasContainer?: boolean; disabled?: () => boolean };

const halves: readonly SplitterPanel[] = [{ defaultSize: 50 }, { defaultSize: 50 }];
const flexible = { defaultSize: 60, min: 0 };

function splitterOn(
  { library, mount, flush }: PrimitiveBrowserEnv,
  options: SplitterOptions,
  { size = 1000, hasContainer = true, disabled = () => false }: Setup = {},
) {
  const calls: unknown[][] = [];
  const container = document.createElement("div");
  container.style.cssText = `width: ${size}px; height: ${size}px`;
  document.body.append(container);
  const count =
    typeof options.panels === "function" ? options.panels().length : options.panels.length;
  const handles = Array.from({ length: count - 1 }, () => {
    const handle = document.createElement("div");
    handle.style.position = "absolute";
    container.append(handle);
    return handle;
  });
  const inputOf = (index: number) => ({ index, disabled: index === 0 && disabled() });
  const splitter: Splitter = mount(() => {
    const created = library.createSplitter<HTMLElement>(tellingCalls(options, calls));
    for (const [index, handle] of handles.entries()) {
      createEffect(
        () => created.getHandleProps(inputOf(index)),
        ({ ref }) => ref(handle),
      );
    }
    return created;
  });
  if (hasContainer) splitter.ref(container);
  const props = (index = 0): SplitterHandleProps => splitter.getHandleProps(inputOf(index));
  for (const [index, handle] of handles.entries()) {
    handle.addEventListener("pointerdown", (event) => props(index).onPointerDown(event));
    handle.addEventListener("keydown", (event) => props(index).onKeyDown(event));
    handle.addEventListener("dblclick", () => props(index).onDblClick());
  }
  flush();
  return {
    splitter,
    calls,
    container,
    handle: (index = 0) => handles[index],
    props,
    value: (index = 0) => props(index)["aria-valuenow"],
    key: (key: string, { index = 0, ...init }: KeyboardEventInit & { index?: number } = {}) => {
      const event = new KeyboardEvent("keydown", { key, cancelable: true, ...init });
      handles[index].dispatchEvent(event);
      flush();
      return event.defaultPrevented;
    },
    pointer: (
      kind: "down" | "move" | "up" | "cancel",
      position: number,
      { index = 0, ...init }: PointerEventInit & { index?: number } = {},
    ) => {
      const event = new PointerEvent(`pointer${kind}`, {
        pointerId: 1,
        clientX: position,
        ...init,
      });
      (kind === "down" ? handles[index] : document).dispatchEvent(event);
      flush();
    },
    doubleClick: () => {
      handles[0].dispatchEvent(new MouseEvent("dblclick"));
      flush();
    },
  };
}

function twoFrames(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
}

function rounded(sizes: readonly SplitterPaneSize[]): readonly SplitterPaneSize[] {
  const near = (size: number) => Math.round(size * 1000) / 1000;
  return sizes.map((size): SplitterPaneSize => {
    if (typeof size === "number") return near(size);
    return size.endsWith("%") ? `${near(Number.parseFloat(size))}%` : size;
  });
}

function untilLoaded<T>(read: () => T): T | "loading" {
  try {
    return read();
  } catch (error) {
    if (error instanceof NotReadyError) return "loading";
    throw error;
  }
}

const thirds = (...mins: number[]): readonly SplitterPanel[] =>
  [20, 30, 50].map((defaultSize, index) => ({ defaultSize, min: mins[index] ?? 0 }));

export const createSplitterSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createSplitter.sizes.default",
      says: "starts at each pane's defaultSize, in the unit it was declared in, with nothing collapsed and no handle active",
      status: "holds",
      env: "browser",
      check: (env) => {
        const percent = splitterOn(env, {
          panels: [{ defaultSize: 33 }, { defaultSize: "34%" }, { defaultSize: 33 }],
        }).splitter;
        expect(percent.sizes()).toEqual([33, "34%", 33]);
        expect(percent.collapsed()).toEqual([false, false, false]);
        expect([percent.activeHandle(), percent.pixelMode()]).toEqual([-1, false]);
        const pixels = splitterOn(env, { panels: [{ defaultSize: "240px" }, flexible] }).splitter;
        expect(pixels.sizes()).toEqual(["240px", 60]);
        expect(pixels.pixelMode()).toBe(true);
      },
    },
    {
      id: "createSplitter.sizes.set",
      says: "setSizes gives the panes other sizes and calls onSizeChange with them, and a call with the same sizes calls nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { splitter, calls } = splitterOn(env, { panels: halves });
        splitter.setSizes([30, 70]);
        splitter.setSizes([30, 70]);
        env.flush();
        expect(splitter.sizes()).toEqual([30, 70]);
        expect(calls).toEqual([["sizes", 30, 70]]);
      },
    },
    {
      id: "createSplitter.sizes.controlled",
      says: "while sizes gives a value, a change is only asked for through onSizeChange, and the next one starts from what sizes gives",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [sizes, setSizes] = env.createSignal<readonly SplitterPaneSize[]>([50, 50]);
        const { splitter, calls, key } = splitterOn(env, { panels: halves, sizes });
        key("ArrowRight");
        key("ArrowRight");
        expect(splitter.sizes()).toEqual([50, 50]);
        expect(calls).toEqual([
          ["sizes", 51, 49],
          ["sizes", 51, 49],
        ]);
        setSizes([51, 49]);
        env.flush();
        expect(splitter.sizes()).toEqual([51, 49]);
      },
    },
    {
      id: "createSplitter.sizes.held-update",
      says: "while the page keeps the old sizes because what the new ones show still loads, a change starts from the sizes that the consumer last wrote",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [sizes, setSizes] = env.createSignal<readonly SplitterPaneSize[]>([50, 50]);
        const takes = { requests: true };
        const asked: (readonly SplitterPaneSize[])[] = [];
        const { splitter, key } = splitterOn(env, {
          panels: halves,
          sizes,
          onSizeChange: (next) => {
            asked.push(next);
            if (takes.requests) setSizes(next);
          },
        });
        const { waiting, load } = heldUpdates(env);
        const shown = pageThatWaits(env, () => {
          const preview = waiting(sizes);
          return () => `preview of ${preview().join("/")}`;
        });
        key("ArrowRight");
        key("ArrowRight");
        expect([shown.text(), asked]).toEqual([
          "preview of 50/50",
          [
            [51, 49],
            [52, 48],
          ],
        ]);
        setSizes([50, 50]);
        env.flush();
        key("ArrowRight");
        expect(asked.slice(2)).toEqual([[51, 49]]);
        takes.requests = false;
        key("ArrowRight");
        key("ArrowRight");
        expect(asked.slice(3)).toEqual([
          [52, 48],
          [52, 48],
        ]);
        await load();
        expect([shown.text(), splitter.sizes()]).toEqual(["preview of 51/49", [51, 49]]);
      },
    },
    {
      id: "createSplitter.sizes.held-pane-count",
      says: "while the page keeps the old panes because the new ones load, a request resizes the panes that the consumer last gave, two requests add up, one for a pane that is going does nothing, and a drag begun before the change asks for nothing more",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const quarters = Array.from({ length: 4 }, () => ({ defaultSize: 25, collapsible: true }));
        const collapsibleHalves = halves.map((panel) => ({ ...panel, collapsible: true }));
        for (const controlled of [true, false]) {
          for (const [first, second] of [
            [quarters, collapsibleHalves],
            [collapsibleHalves, quarters],
          ]) {
            const sizesOf = (panels: readonly SplitterPanel[]) =>
              panels.map(({ defaultSize }) => Number(defaultSize));
            const [panels, setPanels] = env.createSignal<readonly SplitterPanel[]>(first);
            const [given, setGiven] = env.createSignal<readonly SplitterPaneSize[]>(sizesOf(first));
            const asked: (readonly SplitterPaneSize[])[] = [];
            const { splitter, key, pointer } = splitterOn(env, {
              panels,
              sizes: () => (controlled ? given() : undefined),
              onSizeChange: (next) => {
                asked.push(next);
                setGiven(next);
              },
            });
            const { waiting, load } = heldUpdates(env);
            const shown = pageThatWaits(env, () => {
              const preview = waiting(panels);
              return () => `${preview().length} panes`;
            });
            pointer("down", 0);
            setPanels(second);
            setGiven(sizesOf(second));
            env.flush();
            expect(shown.text()).toBe(`${first.length} panes`);

            if (first.length === 4) {
              key("ArrowRight", { index: 2 });
              key("Enter", { index: 2 });
              splitter.collapse(3);
              splitter.reset(2);
              env.flush();
              expect(asked).toEqual([]);
            }
            const [before, after, ...others] = sizesOf(second);
            key("ArrowRight");
            key("ArrowRight");
            splitter.reset(0);
            env.flush();
            splitter.collapse(0);
            env.flush();
            splitter.expand(0);
            env.flush();
            key("ArrowRight");
            expect(asked).toEqual([
              [before + 1, after - 1, ...others],
              [before + 2, after - 2, ...others],
              [before, after, ...others],
              [0, before + after, ...others],
              [before, after, ...others],
              [before + 1, after - 1, ...others],
            ]);
            pointer("move", 10);
            pointer("up", 10);
            if (first.length === 4) {
              pointer("down", 0, { index: 2 });
              pointer("move", 10);
              pointer("up", 10);
            }
            expect(asked).toHaveLength(6);
            await load();
            expect([shown.text(), splitter.sizes()]).toEqual([
              `${second.length} panes`,
              [before + 1, after - 1, ...others],
            ]);
          }
        }
      },
    },
    {
      id: "createSplitter.sizes.pane-count",
      says: "another number of panes gives every pane its defaultSize",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [panels, setPanels] = env.createSignal(halves);
        const { splitter } = splitterOn(env, { panels });
        splitter.setSizes([10, 90]);
        env.flush();
        setPanels(thirds());
        env.flush();
        expect(splitter.sizes()).toEqual([20, 30, 50]);
      },
    },
    {
      id: "createSplitter.sizes.pane-count-again",
      says: "a pane added and removed again leaves the defaultSize of every pane, a size kept from before the change is not what expand gives, and sizes set together with the panes are theirs",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [panels, setPanels] = env.createSignal(halves);
        const { splitter } = splitterOn(env, { panels });
        const changed = (next: readonly SplitterPanel[], sizes?: readonly number[]) => {
          setPanels(next);
          if (sizes) splitter.setSizes(sizes);
          env.flush();
          return splitter.sizes();
        };
        splitter.setSizes([10, 90]);
        env.flush();
        expect(changed(thirds())).toEqual([20, 30, 50]);
        expect(changed([...halves])).toEqual([50, 50]);
        expect(changed(thirds(), [10, 20, 70])).toEqual([10, 20, 70]);
        expect(changed([...halves])).toEqual([50, 50]);
        expect(changed(thirds())).toEqual([20, 30, 50]);

        changed([{ defaultSize: 60, collapsible: true }, { defaultSize: 40 }]);
        splitter.collapse(0);
        env.flush();
        const closed = { defaultSize: 0, collapsible: true };
        expect(changed([closed, { defaultSize: 20 }, { defaultSize: 80 }])).toEqual([0, 20, 80]);
        splitter.expand(0);
        env.flush();
        expect(splitter.sizes()).toEqual([0, 20, 80]);
      },
    },
    {
      id: "createSplitter.handle.attributes",
      says: "a handle is a separator in the tab order, with the size of the pane before it, the least and the greatest size it can reach, its axis and its index",
      status: "holds",
      env: "browser",
      check: (env) => {
        const shown = ({ props }: { props: () => SplitterHandleProps }) =>
          Object.fromEntries(
            Object.entries(props()).filter(
              ([, value]) => typeof value !== "function" && value !== undefined,
            ),
          );
        const panels = [{ defaultSize: 50, min: 10, max: 80 }, { defaultSize: 50 }];
        const common = {
          role: "separator",
          "aria-valuenow": 50,
          "aria-valuemin": 10,
          "aria-valuemax": 80,
          tabindex: 0,
          "data-index": 0,
        };
        expect(shown(splitterOn(env, { panels }))).toEqual({
          ...common,
          "aria-orientation": "vertical",
          "data-orientation": "horizontal",
        });
        expect(shown(splitterOn(env, { panels, orientation: "vertical" }))).toEqual({
          ...common,
          "aria-orientation": "horizontal",
          "data-orientation": "vertical",
        });
      },
    },
    {
      id: "createSplitter.handle.reach",
      says: "the least and the greatest size of a handle are the ones it can reach: the limits of the panes that give or take count, and a collapsed pane is inside them",
      status: "holds",
      env: "browser",
      check: (env) => {
        const reach = (options: SplitterOptions, index = 0) => {
          const { props } = splitterOn(env, options);
          return [props(index)["aria-valuemin"], props(index)["aria-valuemax"]];
        };
        const least = { defaultSize: 50, min: 20 };
        expect(reach({ panels: [least, least] })).toEqual([20, 80]);
        expect(reach({ panels: [halves[0], { defaultSize: 50, max: 70 }] })).toEqual([30, 100]);
        const three = [30, 30, 40].map((defaultSize) => ({ defaultSize, min: 10 }));
        expect(reach({ panels: three })).toEqual([10, 50]);
        expect(reach({ panels: three, redistribute: "nearest" })).toEqual([10, 80]);
        expect(reach({ panels: three, redistribute: "equal" }, 1)).toEqual([10, 60]);
        const capped = [{ defaultSize: 50, min: 10, max: 60 }, least];
        expect(reach({ panels: capped, redistribute: ({ sizes }) => sizes })).toEqual([10, 60]);
        const { splitter, props } = splitterOn(env, {
          panels: [{ defaultSize: 30, min: 20, collapsible: true }, { defaultSize: 70 }],
        });
        splitter.collapse(0);
        env.flush();
        expect([props()["aria-valuenow"], props()["aria-valuemin"]]).toEqual([0, 0]);
      },
    },
    {
      id: "createSplitter.handle.disabled",
      says: "a disabled handle, or each one with enabled false, leaves the tab order, says it is disabled and answers no key, pointer or double click, and works again once it is on",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [disabled, setDisabled] = env.createSignal(true);
        const { calls, key, pointer, doubleClick, props, value } = splitterOn(
          env,
          { panels: [{ defaultSize: 20, collapsible: true }, ...thirds().slice(1)] },
          { disabled },
        );
        const state = (index: number) => {
          const shown = props(index);
          return [shown.tabindex, shown["aria-disabled"], shown["data-disabled"]];
        };
        const useIt = () => {
          for (const name of ["ArrowRight", "Home", "End", "Enter"]) expect(key(name)).toBe(false);
          pointer("down", 0);
          pointer("up", 100);
          doubleClick();
        };
        expect([state(0), state(1)]).toEqual([
          [-1, "true", ""],
          [0, undefined, undefined],
        ]);
        useIt();
        expect(calls).toEqual([]);
        key("ArrowRight", { index: 1 });
        expect(value(1)).toBe(31);
        setDisabled(false);
        env.flush();
        expect(state(0)).toEqual([0, undefined, undefined]);
        key("ArrowRight");
        expect(value()).toBe(21);
        doubleClick();
        expect(rounded([value()])).toEqual([20]);

        const off = splitterOn(env, { panels: halves, enabled: false });
        expect(off.props().tabindex).toBe(-1);
        expect(off.key("ArrowRight")).toBe(false);
        expect(off.calls).toEqual([]);
      },
    },
    {
      id: "createSplitter.keyboard.arrows",
      says: "an arrow along the axis moves the handle by step, 1 by default, and by shiftStep, 10 by default, with Shift, and one across it is left to the page",
      status: "holds",
      env: "browser",
      check: (env) => {
        const across = splitterOn(env, { panels: halves });
        expect(across.key("ArrowRight")).toBe(true);
        expect(across.value()).toBe(51);
        across.key("ArrowLeft", { shiftKey: true });
        expect(across.value()).toBe(41);
        expect([across.key("ArrowUp"), across.key("ArrowDown")]).toEqual([false, false]);
        expect(across.value()).toBe(41);
        const down = splitterOn(env, {
          panels: halves,
          orientation: "vertical",
          step: 5,
          shiftStep: 20,
        });
        down.key("ArrowDown", { shiftKey: true });
        down.key("ArrowUp");
        expect(down.value()).toBe(65);
        expect([down.key("ArrowLeft"), down.key("ArrowRight"), down.key("a")]).toEqual([
          false,
          false,
          false,
        ]);
        expect(down.value()).toBe(65);
      },
    },
    {
      id: "createSplitter.keyboard.rtl",
      says: "with dir rtl, or without dir on an element that the page shows right to left, the horizontal arrows are turned round",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { key, value } = splitterOn(env, { panels: halves, dir: "rtl" });
        key("ArrowRight");
        expect(value()).toBe(49);
        key("ArrowLeft");
        expect(value()).toBe(50);
        for (const [dir, expected] of [
          [undefined, 49],
          ["ltr", 51],
        ] as const) {
          const onRtlPage = splitterOn(env, { panels: halves, dir });
          onRtlPage.container.dir = "rtl";
          onRtlPage.key("ArrowRight");
          expect(onRtlPage.value()).toBe(expected);
        }
      },
    },
    {
      id: "createSplitter.keyboard.home-end",
      says: "Home gives the pane before the handle the least size it can reach and End the greatest, and neither collapses or opens a pane",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { key, value } = splitterOn(env, {
          panels: [{ defaultSize: 50, min: 20, max: 80 }, { defaultSize: 50 }],
        });
        expect(key("Home")).toBe(true);
        expect(value()).toBe(20);
        key("End");
        expect(value()).toBe(80);
        const three = splitterOn(env, {
          panels: [30, 30, 40].map((defaultSize) => ({ defaultSize, min: 10, collapsible: true })),
          redistribute: "nearest",
        });
        three.key("End");
        expect(three.splitter.sizes()).toEqual([80, 10, 10]);
        three.splitter.collapse(0);
        env.flush();
        three.key("Home");
        expect(three.value()).toBe(0);
      },
    },
    {
      id: "createSplitter.keyboard.enter",
      says: "Enter collapses the collapsible pane beside the handle, the smaller one of two, and opens it again, and is left to the page when neither collapses",
      status: "holds",
      env: "browser",
      check: (env) => {
        const closable = (defaultSize: number) => ({ defaultSize, collapsible: true });
        const { key, splitter } = splitterOn(env, { panels: [closable(30), { defaultSize: 70 }] });
        expect(key("Enter")).toBe(true);
        expect(splitter.sizes()).toEqual([0, 100]);
        key("Enter");
        expect(splitter.sizes()).toEqual([30, 70]);
        const both = splitterOn(env, { panels: [closable(60), closable(40)] });
        both.key("Enter");
        expect(both.splitter.sizes()).toEqual([100, 0]);
        expect(splitterOn(env, { panels: halves }).key("Enter")).toBe(false);
      },
    },
    {
      id: "createSplitter.resize.limits",
      says: "however far a handle goes, both panes stay within their min and max, the sizes keep their sum, and each keeps its unit",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { key, splitter } = splitterOn(env, {
          panels: [
            { defaultSize: 50, min: 10, max: 90 },
            { defaultSize: "50%", min: 20, max: "80%" },
          ],
          step: 7,
        });
        for (let press = 0; press < 20; press += 1) key("ArrowRight");
        expect(splitter.sizes()).toEqual([80, "20%"]);
        for (let press = 0; press < 20; press += 1) key("ArrowLeft");
        expect(splitter.sizes()).toEqual([20, "80%"]);
      },
    },
    {
      id: "createSplitter.resize.collapses",
      says: "a resize that takes a collapsible pane under its collapseThreshold, or its min without one, collapses it, tells onCollapseChange and gives its space to the neighbour, a key that grows it opens it at its min, and a drag does once it reaches the threshold",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { key, pointer, splitter, calls } = splitterOn(env, {
          panels: [
            { defaultSize: 30, min: 20, collapsible: true, collapseThreshold: 10 },
            halves[0],
          ],
          step: 15,
          shiftStep: 25,
        });
        key("ArrowLeft");
        expect(splitter.sizes()[0]).toBe(20);
        key("ArrowLeft");
        expect(splitter.sizes()[0]).toBe(0);
        expect(splitter.collapsed()).toEqual([true, false]);
        expect(calls.slice(1)).toEqual([
          ["collapsed", 0, true],
          ["sizes", 0, 80],
        ]);
        key("ArrowRight");
        expect(splitter.sizes()).toEqual([20, 60]);
        expect(calls.slice(3)).toEqual([
          ["collapsed", 0, false],
          ["sizes", 20, 60],
        ]);
        splitter.collapse(0);
        env.flush();
        pointer("down", 0);
        pointer("up", 90);
        expect(splitter.sizes()).toEqual([0, 80]);
        pointer("down", 0);
        pointer("up", 100);
        expect(splitter.sizes()).toEqual([20, 60]);
        for (const redistribute of [undefined, "nearest", "equal"] as const) {
          const behind = splitterOn(env, {
            panels: [
              { defaultSize: 60 },
              { defaultSize: 40, min: 0, collapsible: true, collapseThreshold: 20 },
            ],
            redistribute,
            step: 25,
          });
          behind.key("ArrowRight");
          expect(behind.splitter.sizes()).toEqual([100, 0]);
          expect(behind.calls).toEqual([
            ["collapsed", 1, true],
            ["sizes", 100, 0],
          ]);
        }
      },
    },
    {
      id: "createSplitter.collapse.and-expand",
      says: "collapse gives a collapsible pane's space to its neighbour, expand gives it back the size it had, whichever pane collapsed since, taking first from the pane that got it, toggleCollapse does the one or the other, and a pane that is not collapsible stays",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { splitter, calls } = splitterOn(env, {
          panels: [{ defaultSize: 30, collapsible: true }, { defaultSize: 70 }],
        });
        const after = (run: () => void) => {
          run();
          env.flush();
          return splitter.sizes();
        };
        expect(after(() => splitter.collapse(1))).toEqual([30, 70]);
        expect(after(() => splitter.setSizes([40, 60]))).toEqual([40, 60]);
        expect(after(() => splitter.collapse(0))).toEqual([0, 100]);
        expect(splitter.collapsed()).toEqual([true, false]);
        expect(after(() => splitter.expand(0))).toEqual([40, 60]);
        expect(calls.slice(1)).toEqual([
          ["collapsed", 0, true],
          ["sizes", 0, 100],
          ["collapsed", 0, false],
          ["sizes", 40, 60],
        ]);
        expect(after(() => splitter.toggleCollapse(0))).toEqual([0, 100]);
        expect(after(() => splitter.toggleCollapse(0))).toEqual([40, 60]);
        const closable = (defaultSize: number) => ({ defaultSize, collapsible: true });
        const three = splitterOn(env, {
          panels: [closable(20), { defaultSize: 30 }, closable(50)],
        }).splitter;
        three.collapse(2);
        env.flush();
        expect(three.sizes()).toEqual([20, 80, 0]);
        three.collapse(0);
        three.expand(2);
        env.flush();
        expect(three.sizes()).toEqual([0, 50, 50]);
        const kept = splitterOn(env, {
          panels: [closable(30), { defaultSize: 40, min: 10 }, closable(30)],
        }).splitter;
        kept.setSizes([20, 50, 30]);
        kept.collapse(0);
        kept.collapse(2);
        kept.expand(0);
        env.flush();
        expect(kept.sizes()).toEqual([20, 80, 0]);
        const side = { defaultSize: 30, min: 10 };
        const middle = splitterOn(env, {
          panels: [side, { ...closable(40), min: 20 }, side],
          step: 30,
        });
        middle.key("ArrowLeft", { index: 1 });
        expect(middle.splitter.sizes()).toEqual([30, 0, 70]);
        middle.splitter.expand(1);
        env.flush();
        expect(middle.splitter.sizes()).toEqual([30, 40, 30]);
        const half = { defaultSize: 50 };
        const shut = splitterOn(env, { panels: [half, { ...closable(0), min: 20 }, half] });
        shut.splitter.expand(1);
        env.flush();
        expect(shut.splitter.sizes()).toEqual([30, 20, 50]);
      },
    },
    {
      id: "createSplitter.collapse.spreads",
      says: "a pane that collapses, by a call or a handle, gives its space to the nearest open panes, each up to its max, and stays open while they cannot hold all of it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const panels = (max: number) => [
          { defaultSize: 40, max: 50 },
          { defaultSize: 20, min: 10, collapsible: true },
          { defaultSize: 40, max },
        ];
        const after = (max: number, use: (on: ReturnType<typeof splitterOn>) => void) => {
          const on = splitterOn(env, { panels: panels(max), step: 50 });
          use(on);
          env.flush();
          return on.splitter.sizes();
        };
        expect(after(100, ({ splitter }) => splitter.collapse(1))).toEqual([50, 0, 50]);
        expect(after(100, ({ key }) => key("ArrowRight"))).toEqual([50, 0, 50]);
        expect(after(40, ({ splitter }) => splitter.collapse(1))).toEqual([40, 20, 40]);
        expect(after(40, ({ key }) => key("ArrowRight"))).toEqual([50, 10, 40]);
        const closable = { defaultSize: 50, collapsible: true };
        const { splitter, calls } = splitterOn(env, {
          panels: [{ ...closable, defaultSize: 0 }, closable, { defaultSize: 50 }],
        });
        splitter.collapse(1);
        env.flush();
        expect(splitter.sizes()).toEqual([0, 0, 100]);
        expect(calls[0]).toEqual(["collapsed", 1, true]);
        const zero = splitterOn(env, { panels: [{ defaultSize: 0 }, { defaultSize: 100 }] });
        expect(zero.splitter.collapsed()).toEqual([false, false]);
      },
    },
    {
      id: "createSplitter.collapse.forgets",
      says: "once a collapsed pane has opened, the size it had before that collapse is no longer what expand gives",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { splitter, pointer } = splitterOn(env, {
          panels: [{ defaultSize: 40, min: 20, collapsible: true }, { defaultSize: 60 }],
        });
        splitter.setSizes([30, 70]);
        pointer("down", 300);
        pointer("up", 50);
        expect(splitter.sizes()).toEqual([0, 100]);
        pointer("down", 0);
        pointer("up", 500);
        expect(splitter.sizes()).toEqual([50, 50]);
        splitter.setSizes([0, 100]);
        splitter.expand(0);
        env.flush();
        expect(splitter.sizes()).toEqual([40, 60]);
      },
    },
    {
      id: "createSplitter.collapse.no-room",
      says: "expand does nothing and calls nothing while the panes beside it cannot give its min",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { splitter, calls } = splitterOn(env, {
          panels: [
            { defaultSize: 30, collapsible: true },
            { defaultSize: 70, min: 100 },
          ],
        });
        splitter.collapse(0);
        env.flush();
        calls.length = 0;
        splitter.expand(0);
        env.flush();
        expect(splitter.sizes()).toEqual([0, 100]);
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createSplitter.drag.resizes",
      says: "a drag moves the handle by the distance of the pointer, once a frame and at its release, marks the handle from the press, and tells its start as it first moves and its end",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, pointer, props, splitter } = splitterOn(env, { panels: halves });
        pointer("down", 500);
        expect([splitter.activeHandle(), props()["data-active"]]).toEqual([0, ""]);
        pointer("move", 510);
        pointer("move", 540);
        expect(calls).toEqual([]);
        await twoFrames();
        pointer("up", 600);
        expect(calls).toEqual([
          ["start", 0],
          ["sizes", 54, 46],
          ["sizes", 60, 40],
          ["end", 0, 60, 40],
        ]);
        expect([splitter.activeHandle(), props()["data-active"]]).toEqual([-1, undefined]);
      },
    },
    {
      id: "createSplitter.drag.press-alone",
      says: "a press and release where it was calls nothing and changes no size, beside a collapsed pane too, and a double click after it still resets",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, pointer, doubleClick, splitter } = splitterOn(env, {
          panels: [{ defaultSize: 30, min: 20, collapsible: true }, { defaultSize: 70 }],
        });
        splitter.setSizes([0, 100]);
        env.flush();
        calls.length = 0;
        pointer("down", 5);
        pointer("move", 5);
        pointer("up", 5);
        expect([splitter.sizes(), calls, splitter.activeHandle()]).toEqual([[0, 100], [], -1]);
        doubleClick();
        expect(splitter.sizes()).toEqual([30, 70]);
      },
    },
    {
      id: "createSplitter.drag.axis",
      says: "a vertical splitter follows the pointer down, and a horizontal one with dir rtl, or without dir on an element that the page shows right to left, follows it leftwards",
      status: "holds",
      env: "browser",
      check: (env) => {
        const down = splitterOn(env, { panels: halves, orientation: "vertical" });
        down.pointer("down", 0, { clientY: 100 });
        down.pointer("up", 900, { clientY: 200 });
        expect(down.value()).toBe(60);
        const mirrored = splitterOn(env, { panels: halves, dir: "rtl" });
        mirrored.pointer("down", 100);
        mirrored.pointer("up", 200);
        expect(mirrored.value()).toBe(40);
        const onRtlPage = splitterOn(env, { panels: halves });
        onRtlPage.container.dir = "rtl";
        onRtlPage.pointer("down", 100);
        onRtlPage.pointer("up", 200);
        expect(onRtlPage.value()).toBe(40);
      },
    },
    {
      id: "createSplitter.drag.disabled",
      says: "a handle that is turned off during a drag ends it once, and the move that waited for a frame resizes nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [disabled, setDisabled] = env.createSignal(false);
        const { calls, pointer, splitter } = splitterOn(env, { panels: halves }, { disabled });
        pointer("down", 500);
        pointer("move", 600);
        await twoFrames();
        pointer("move", 700);
        setDisabled(true);
        env.flush();
        await twoFrames();
        pointer("up", 700);
        expect(calls).toEqual([
          ["start", 0],
          ["sizes", 60, 40],
          ["end", 0, 60, 40],
        ]);
        expect(splitter.activeHandle()).toBe(-1);
      },
    },
    {
      id: "createSplitter.drag.dispose",
      says: "an owner disposed during a drag ends it and leaves no style on the body",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, pointer } = splitterOn(env, { panels: halves });
        pointer("down", 500);
        pointer("move", 600);
        await twoFrames();
        env.unmount();
        pointer("up", 700);
        await Promise.resolve();
        expect(calls).toEqual([
          ["start", 0],
          ["sizes", 60, 40],
          ["end", 0, 60, 40],
        ]);
        expect(document.body.getAttribute("style") ?? "").toBe("");
      },
    },
    {
      id: "createSplitter.dispose.idle",
      says: "once its owner is disposed a handle still on the page starts no drag and takes no key, every command does nothing, and a drag it ended is told once",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, handle, splitter } = splitterOn(env, {
          panels: [{ defaultSize: 50, collapsible: true }, halves[1]],
        });
        const { onPointerDown, onKeyDown, onDblClick } = splitter.getHandleProps({ index: 0 });
        handle().addEventListener("pointerdown", onPointerDown);
        handle().addEventListener("keydown", onKeyDown);
        handle().addEventListener("dblclick", onDblClick);
        const press = () => {
          handle().dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, clientX: 500 }));
        };
        press();
        document.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 600 }));
        await twoFrames();
        const told = calls.length;
        env.unmount();
        press();
        document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 700 }));
        const event = new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true });
        handle().dispatchEvent(event);
        handle().dispatchEvent(new MouseEvent("dblclick"));
        splitter.setSizes([10, 90]);
        splitter.collapse(0);
        splitter.expand(0);
        splitter.toggleCollapse(0);
        splitter.reset(0);
        await Promise.resolve();
        env.flush();
        expect(event.defaultPrevented).toBe(false);
        expect(calls.slice(told)).toEqual([["end", 0, 60, 40]]);
      },
    },
    {
      id: "createSplitter.dispose.in-a-callback",
      says: "an onSizeChange that disposes the owner as a drag is released leaves one onResizeEnd, a microtask later",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const ends: number[] = [];
        const { pointer } = splitterOn(env, {
          panels: halves,
          onSizeChange: () => env.unmount(),
          onResizeEnd: (index) => ends.push(index),
        });
        pointer("down", 500);
        pointer("up", 600);
        await Promise.resolve();
        expect(ends).toEqual([0]);
      },
    },
    {
      id: "createSplitter.drag.child-click",
      says: "a button inside a handle gets its click",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { handle } = splitterOn(env, { panels: halves });
        const button = document.createElement("button");
        button.textContent = "Collapse";
        handle().append(button);
        const clicks = env.record(button, "click");
        await env.click(button);
        expect(clicks).toHaveLength(1);
      },
    },
    {
      id: "createSplitter.drag.no-container-size",
      says: "in a container of size 0, or with none, a drag changes nothing and calls nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, pointer } = splitterOn(env, { panels: halves }, { size: 0 });
        pointer("down", 100);
        pointer("up", 300);
        expect(calls).toEqual([]);
        const loose = splitterOn(env, { panels: halves }, { hasContainer: false });
        loose.pointer("down", 100);
        loose.pointer("up", 300);
        expect(loose.calls).toEqual([]);
      },
    },
    {
      id: "createSplitter.drag.one-pointer",
      says: "a drag belongs to the pointer that pressed the handle: another one neither moves nor ends it, a press of another button starts none, and a second press of the same pointer ends the first drag",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, pointer } = splitterOn(env, { panels: halves });
        pointer("down", 500, { button: 2 });
        expect(calls).toEqual([]);
        pointer("down", 500);
        pointer("down", 100, { pointerId: 2 });
        pointer("up", 900, { pointerId: 2 });
        pointer("up", 510);
        expect(calls).toEqual([
          ["start", 0],
          ["sizes", 51, 49],
          ["end", 0, 51, 49],
        ]);
        calls.length = 0;
        pointer("down", 0);
        pointer("move", 10);
        await twoFrames();
        pointer("down", 10);
        pointer("up", 20);
        expect(calls.map(([kind]) => kind)).toEqual([
          "start",
          "sizes",
          "end",
          "start",
          "sizes",
          "end",
        ]);
      },
    },
    {
      id: "createSplitter.drag.cancelled",
      says: "a drag that the browser cancels, or whose handle loses the pointer, ends with the sizes it last showed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, handle, pointer, splitter } = splitterOn(env, { panels: halves });
        const lose = () => {
          handle().dispatchEvent(new PointerEvent("lostpointercapture", { pointerId: 1 }));
          env.flush();
        };
        for (const [end, shown] of [
          [() => pointer("cancel", 0), 54],
          [lose, 58],
        ] as const) {
          pointer("down", 500);
          pointer("move", 540);
          await twoFrames();
          pointer("move", 700);
          end();
          expect(calls.at(-1)).toEqual(["end", 0, shown, 100 - shown]);
          expect(splitter.activeHandle()).toBe(-1);
        }
        calls.length = 0;
        pointer("down", 500);
        pointer("cancel", 0);
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createSplitter.drag.page-untouched",
      says: "a drag writes no style on the page, and keeps text from being selected until it ends",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { pointer } = splitterOn(env, { panels: halves });
        const canSelect = () =>
          document.body.dispatchEvent(
            new Event("selectstart", { bubbles: true, cancelable: true }),
          );
        pointer("down", 500);
        expect(canSelect()).toBe(false);
        expect(document.body.getAttribute("style") ?? "").toBe("");
        pointer("up", 500);
        expect(canSelect()).toBe(true);
      },
    },
    {
      id: "createSplitter.redistribute.nearest",
      says: "nearest takes from the neighbour until its min and then from the panes behind it, on either side, up to the max of the pane that grows, and collapses a collapsible neighbour asked to go under its threshold, goes on past it to the panes behind, and tells every collapsible pane it shuts",
      status: "holds",
      env: "browser",
      check: (env) => {
        const right = splitterOn(env, {
          panels: thirds(0, 10, 10),
          redistribute: "nearest",
          step: 25,
        });
        right.key("ArrowRight");
        expect(right.splitter.sizes()).toEqual([45, 10, 45]);
        const left = splitterOn(env, { panels: thirds(5, 30), redistribute: "nearest", step: 15 });
        left.key("ArrowLeft", { index: 1 });
        expect(left.splitter.sizes()).toEqual([5, 30, 65]);
        const [grows, ...others] = thirds();
        const capped = splitterOn(env, {
          panels: [{ ...grows, max: 30 }, ...others],
          redistribute: "nearest",
          step: 40,
        });
        capped.key("ArrowRight");
        expect(capped.splitter.sizes()).toEqual([30, 20, 50]);
        const [side, middle] = [
          { defaultSize: 30, min: 10 },
          { defaultSize: 40, min: 20, collapsible: true },
        ];
        const shuts = splitterOn(env, {
          panels: [side, middle, side],
          redistribute: "nearest",
          step: 25,
        });
        shuts.key("ArrowRight");
        expect(shuts.splitter.sizes()).toEqual([70, 0, 30]);
        expect(shuts.calls).toEqual([
          ["collapsed", 1, true],
          ["sizes", 70, 0, 30],
        ]);
        const all = splitterOn(env, {
          panels: thirds(0, 10).map((panel, index) => ({ ...panel, collapsible: index === 2 })),
          redistribute: "nearest",
          step: 80,
        });
        all.key("ArrowRight");
        expect(all.calls).toEqual([
          ["collapsed", 2, true],
          ["sizes", 90, 10, 0],
        ]);
      },
    },
    {
      id: "createSplitter.redistribute.equal",
      says: "equal takes the same from every pane on that side, on either side, and what one at its min cannot give from the others",
      status: "holds",
      env: "browser",
      check: (env) => {
        const equal = splitterOn(env, { panels: thirds(), redistribute: "equal", step: 20 });
        equal.key("ArrowRight");
        expect(rounded(equal.splitter.sizes())).toEqual([40, 20, 40]);
        const short = splitterOn(env, {
          panels: thirds(0, 28),
          redistribute: "equal",
          step: 20,
        });
        short.key("ArrowRight");
        expect(rounded(short.splitter.sizes())).toEqual([40, 28, 32]);
        const left = splitterOn(env, { panels: thirds(12), redistribute: "equal", step: 20 });
        left.key("ArrowLeft", { index: 1 });
        expect(rounded(left.splitter.sizes())).toEqual([12, 18, 70]);
      },
    },
    {
      id: "createSplitter.redistribute.function",
      says: "a function gets the sizes, the resolved panes, the handle and the distance, and what it returns are the sizes",
      status: "holds",
      env: "browser",
      check: (env) => {
        const inputs: unknown[] = [];
        const { key, splitter } = splitterOn(env, {
          panels: thirds(0, 10),
          redistribute: (input) => {
            inputs.push(input);
            return [50, 10, 40];
          },
          step: 5,
        });
        key("ArrowRight");
        expect(splitter.sizes()).toEqual([50, 10, 40]);
        const resolved = { max: 100, collapsible: false };
        expect(inputs).toEqual([
          {
            sizes: [20, 30, 50],
            panels: [
              { ...resolved, defaultSize: 20, min: 0, collapseThreshold: 0 },
              { ...resolved, defaultSize: 30, min: 10, collapseThreshold: 10 },
              { ...resolved, defaultSize: 50, min: 0, collapseThreshold: 0 },
            ],
            handleIndex: 0,
            delta: 5,
          },
        ]);
      },
    },
    {
      id: "createSplitter.redistribute.collapsed-pane",
      says: "nearest and equal take nothing from a collapsed pane, and open a collapsed pane at its min or not at all",
      status: "holds",
      env: "browser",
      check: (env) => {
        const closable = { defaultSize: 30, min: 20, collapsible: true };
        for (const redistribute of ["nearest", "equal"] as const) {
          const behind = splitterOn(env, {
            panels: [{ defaultSize: 30 }, { defaultSize: 40 }, closable],
            redistribute,
          });
          behind.splitter.collapse(2);
          env.flush();
          behind.key("ArrowRight");
          expect(behind.splitter.sizes()).toEqual([31, 69, 0]);
          const opens = splitterOn(env, {
            panels: [closable, { defaultSize: 40 }, { defaultSize: 30 }],
            redistribute,
          });
          opens.splitter.collapse(0);
          env.flush();
          opens.key("ArrowRight");
          expect(rounded(opens.splitter.sizes())[0]).toBe(20);
        }
      },
    },
    {
      id: "createSplitter.pixels.values",
      says: "with a size in px or rem anywhere, the values of a handle are pixels, a rem is the root's font size, and they follow the container",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
        for (const [panel, pixels] of [
          [{ defaultSize: "240px" }, 240],
          [{ defaultSize: "10rem" }, 10 * rem],
          [{ defaultSize: 30, collapsible: true, collapseThreshold: "120px" }, 300],
        ] as const) {
          const rest = { defaultSize: 70 };
          const { container, value } = splitterOn(env, { panels: [panel, rest] });
          await expect.poll(() => (env.flush(), value()), env.engineWait).toBe(pixels);
          if (panel.defaultSize === 30) {
            container.style.width = "500px";
            await expect.poll(() => (env.flush(), value()), env.engineWait).toBe(150);
          }
          container.remove();
        }
        const empty = splitterOn(env, {
          panels: [{ defaultSize: "200px" }, { defaultSize: 0 }, { defaultSize: 0 }],
          orientation: "vertical",
        });
        await expect.poll(() => (env.flush(), empty.value()), env.engineWait).toBe(200);
        expect(empty.value(1)).toBe(0);
      },
    },
    {
      id: "createSplitter.pixels.fits",
      says: "in pixels a container that shrinks puts the open panes back within their min and max and tells onSizeChange, and leaves panes that still fit alone, and a drag that is going on until it ends",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const panels: readonly SplitterPanel[] = [
          { defaultSize: "240px", min: "160px", max: "50%" },
          { defaultSize: 100 },
        ];
        const { calls, container, props, value } = splitterOn(env, { panels });
        await expect.poll(() => (env.flush(), value()), env.engineWait).toBe(240);
        container.style.width = "600px";
        await expect.poll(() => (env.flush(), props()["aria-valuemax"]), env.engineWait).toBe(300);
        expect(calls).toEqual([]);
        container.style.width = "400px";
        await expect.poll(() => (env.flush(), value()), env.engineWait).toBe(200);
        expect(calls).toEqual([["sizes", "200px", 50]]);
        const dragged = splitterOn(env, { panels });
        await expect.poll(() => (env.flush(), dragged.value()), env.engineWait).toBe(240);
        dragged.pointer("down", 240);
        dragged.container.style.width = "400px";
        await expect
          .poll(() => (env.flush(), dragged.props()["aria-valuemax"]), env.engineWait)
          .toBe(240);
        expect(dragged.calls).toEqual([]);
        dragged.pointer("up", 240);
        expect(dragged.calls).toEqual([["sizes", "200px", 50]]);
      },
    },
    {
      id: "createSplitter.pixels.handles",
      says: "the panes share the container without the handles that take room in it, in percentages too",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const sizes: readonly SplitterPaneSize[] = ["200px", 20];
        for (const defaultSize of sizes) {
          const { container, handle, pointer, splitter, value } = splitterOn(env, {
            panels: [{ defaultSize }, { defaultSize: 80 }],
          });
          container.style.display = "flex";
          handle().style.cssText = "flex: none; width: 30px; margin: 0 -5px";
          container.style.width = "1020px";
          if (splitter.pixelMode()) {
            container.style.width = "1021px";
            await expect.poll(() => (env.flush(), value()), env.engineWait).toBe(200);
            container.style.width = "1020px";
          }
          pointer("down", 100);
          pointer("up", 200);
          expect(rounded(splitter.sizes())).toEqual([splitter.pixelMode() ? "300px" : 30, 70]);
        }
      },
    },
    {
      id: "createSplitter.panes.style",
      says: "getPaneStyle gives a pane its share of the container, and in pixels its own length or its share of what the others leave, so the panes show the sizes, whatever they hold, and fill the container",
      status: "holds",
      env: "browser",
      check: (env) => {
        const shownWith = (panels: readonly SplitterPanel[]) => {
          const { container, splitter } = splitterOn(env, { panels });
          container.style.display = "flex";
          return panels
            .map((_panel, index) => {
              const pane = document.createElement("div");
              pane.textContent = "Navigation";
              const styles = splitter.getPaneStyle(index);
              for (const [name, value] of Object.entries(styles)) {
                pane.style.setProperty(name, String(value));
              }
              container.append(pane);
              return pane;
            })
            .map((pane) => Math.round(pane.getBoundingClientRect().width));
        };
        expect(shownWith([{ defaultSize: 30 }, { defaultSize: "70%" }])).toEqual([300, 700]);
        expect(shownWith([{ defaultSize: "200px" }, { defaultSize: 40 }])).toEqual([200, 800]);
        expect(shownWith([{ defaultSize: "800px" }, { defaultSize: "1200px" }])).toEqual([
          400, 600,
        ]);
        expect(shownWith([{ defaultSize: 0 }, { defaultSize: 100 }])).toEqual([0, 1000]);
        expect(shownWith([{ defaultSize: "0px" }, { defaultSize: 100 }])).toEqual([0, 1000]);
      },
    },
    {
      id: "createSplitter.pixels.steps",
      says: "in pixels a step in px or rem moves by that, a bare one by that share of the container, and a max in px holds",
      status: "holds",
      env: "browser",
      check: (env) => {
        const after = (
          step: SplitterPaneSize,
          max?: SplitterPaneSize,
          defaultSize: SplitterPaneSize = "240px",
        ) => {
          const { key, splitter } = splitterOn(env, {
            panels: [{ defaultSize, max }, flexible],
            step,
          });
          key("ArrowRight");
          return splitter.sizes()[0];
        };
        expect([after("10px"), after(1), after("100px", "300px")]).toEqual([
          "250px",
          "250px",
          "300px",
        ]);
        expect(after("1rem", undefined, "10rem")).toBe("11rem");
      },
    },
    {
      id: "createSplitter.pixels.drag",
      says: "in pixels a drag writes a fixed pane in its own unit and every flexible one as its share, so the handle stays under the pointer, and leaves the other fixed panes alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        const dragged = (options: SplitterOptions, to: number, index = 0) => {
          const { pointer, splitter } = splitterOn(env, options);
          pointer("down", 100, { index });
          pointer("up", to, { index });
          return rounded(splitter.sizes());
        };
        const panels: readonly SplitterPanel[] = [{ defaultSize: "200px" }, flexible];
        expect(dragged({ panels }, 150)).toEqual(["250px", 75]);
        expect(dragged({ panels, dir: "rtl" }, 150)).toEqual(["150px", 85]);
        const three: readonly SplitterPanel[] = [
          { defaultSize: "240px" },
          { defaultSize: 50 },
          { defaultSize: "50%" },
        ];
        expect(dragged({ panels: three }, 200, 1)).toEqual(["240px", 48, "28%"]);
        const four = ["200px", 50, 25, 25] as const;
        expect(dragged({ panels: four.map((defaultSize) => ({ defaultSize })) }, 200, 1)).toEqual([
          "200px",
          50,
          10,
          20,
        ]);
      },
    },
    {
      id: "createSplitter.pixels.same-tick",
      says: "a request after a setSizes that brings the first px size, in the same tick or once the sizes are percentages again, gives the sizes it gives with a flush between",
      status: "holds",
      env: "browser",
      check: (env) => {
        const panels = [{ defaultSize: 30, collapsible: true }, { defaultSize: 70 }];
        const { splitter, calls } = splitterOn(env, { panels });
        splitter.setSizes(["200px", 80]);
        splitter.collapse(0);
        splitter.expand(0);
        env.flush();
        expect(calls.filter(([kind]) => kind === "sizes")).toEqual([
          ["sizes", "200px", 80],
          ["sizes", "0px", 100],
          ["sizes", "200px", 80],
        ]);
        const keyed = splitterOn(env, { panels });
        keyed.splitter.setSizes(["200px", 80]);
        keyed.key("ArrowRight");
        expect(keyed.splitter.sizes()).toEqual(["210px", 79]);

        const { splitter: again } = splitterOn(env, { panels });
        for (const ask of [
          () => again.setSizes(["200px", 80]),
          () => again.collapse(0),
          () => again.setSizes([0, 100]),
          () => again.expand(0),
        ]) {
          ask();
          env.flush();
        }
        expect(again.sizes()).toEqual([20, 80]);
      },
    },
    {
      id: "createSplitter.pixels.collapse",
      says: "a fixed pane collapses to 0 of its own unit, by a call or a drag, and expands to the size it had, and the other panes get back the space they had, if each flexible pane had some",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { pointer, splitter } = splitterOn(env, {
          panels: [
            { defaultSize: "240px", min: "0px", collapsible: true, collapseThreshold: "120px" },
            flexible,
          ],
        });
        const expanded = () => {
          splitter.expand(0);
          env.flush();
          return splitter.sizes()[0];
        };
        splitter.collapse(0);
        env.flush();
        expect(splitter.sizes()[0]).toBe("0px");
        expect(splitter.collapsed()).toEqual([true, false]);
        expect(expanded()).toBe("240px");
        pointer("down", 300);
        pointer("up", 100);
        expect(splitter.sizes()[0]).toBe("0px");
        expect(expanded()).toBe("240px");
        const after = (panels: readonly SplitterPanel[], pane: number) => {
          const { splitter: other } = splitterOn(env, { panels });
          other.collapse(pane);
          other.expand(pane);
          env.flush();
          return rounded(other.sizes());
        };
        const wide = { defaultSize: "800px", collapsible: true } as const;
        expect(after([wide, wide], 0)).toEqual(["800px", "800px"]);
        const quarter = { defaultSize: 25 };
        const fixed = { defaultSize: "200px" } as const;
        const half = { defaultSize: 50, collapsible: true };
        expect(after([fixed, half, quarter, quarter], 1)).toEqual(["200px", 40, 20, 20]);
      },
    },
    {
      id: "createSplitter.pixels.overflow",
      says: "fixed panes larger than the container keep their sum when a handle moves, and take the size they are shown at once a resize makes them fit",
      status: "holds",
      env: "browser",
      check: (env) => {
        const wide = { defaultSize: "600px" } as const;
        const empty = { defaultSize: 1 };
        const dragged = (panels: readonly SplitterPanel[], by: number, index = 0) => {
          const { pointer, splitter } = splitterOn(env, { panels });
          pointer("down", 300, { index });
          pointer("up", 300 + by, { index });
          return splitter
            .sizes()
            .map((size) => Math.round(Number.parseFloat(String(size)) * 1000) / 1000);
        };
        expect(dragged([wide, wide], 0)).toEqual([600, 600]);
        expect(dragged([wide, wide], 50)).toEqual([660, 540]);
        expect(dragged([{ defaultSize: "1200px" }, empty], -200)).toEqual([800, 20]);
        expect(dragged([wide, wide, empty, empty], -200, 1)).toEqual([500, 300, 20, 0]);
        const keyed = splitterOn(env, { panels: [wide, wide], step: "10px" });
        keyed.key("ArrowRight");
        expect(keyed.splitter.sizes()).toEqual(["612px", "588px"]);
      },
    },
    {
      id: "createSplitter.pixels.no-container-size",
      says: "in pixels with no container to measure, a pane still collapses and expands alone, and a key or a reset does nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, key, splitter } = splitterOn(
          env,
          { panels: [{ defaultSize: "240px", collapsible: true }, flexible] },
          { size: 0 },
        );
        splitter.collapse(0);
        env.flush();
        expect(splitter.sizes()).toEqual(["0px", 60]);
        splitter.expand(0);
        env.flush();
        expect(splitter.sizes()).toEqual(["240px", 60]);
        calls.length = 0;
        key("ArrowRight");
        splitter.reset(0);
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createSplitter.reset.default-ratio",
      says: "reset gives the two panes of a handle their default ratio within the space they have, inside their min and max and halved when both defaults are 0, leaves the others alone, and does nothing for a handle with no pane on both sides",
      status: "holds",
      env: "browser",
      check: (env) => {
        const afterReset = (panels: readonly SplitterPanel[], sizes: readonly number[]) => {
          const { splitter } = splitterOn(env, { panels });
          splitter.setSizes(sizes);
          splitter.reset(0);
          env.flush();
          return splitter.sizes();
        };
        expect(afterReset(thirds(), [10, 20, 70])).toEqual([12, 18, 70]);
        const narrow = [{ defaultSize: 20 }, { defaultSize: 60, min: 50 }, { defaultSize: 20 }];
        expect(afterReset(narrow, [55, 5, 40])).toEqual([10, 50, 40]);
        const closed = [{ defaultSize: 0 }, { defaultSize: 0 }, { defaultSize: 100 }];
        expect(afterReset(closed, [10, 30, 60])).toEqual([20, 20, 60]);
        const { splitter, calls } = splitterOn(env, { panels: halves });
        splitter.setSizes([30, 70]);
        splitter.reset(1);
        splitter.reset(-1);
        expect(calls).toEqual([["sizes", 30, 70]]);
      },
    },
    {
      id: "createSplitter.reset.no-room",
      says: "a reset or a key changes nothing when the two panes of the handle have less space than their mins, so a collapsed pane never opens under its min",
      status: "holds",
      env: "browser",
      check: (env) => {
        const panels = [
          { defaultSize: 30, min: 20, collapsible: true },
          { defaultSize: 30, min: 20 },
          { defaultSize: 40 },
        ];
        const { splitter, calls, key } = splitterOn(env, { panels });
        splitter.setSizes([0, 30, 70]);
        calls.length = 0;
        splitter.reset(0);
        key("ArrowRight");
        env.flush();
        expect([splitter.sizes(), calls]).toEqual([[0, 30, 70], []]);
      },
    },
    {
      id: "createSplitter.reset.double-click",
      says: "a double click on a handle resets its two panes, unless resetOnDoubleClick is false",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const [resetOnDoubleClick, expected] of [
          [undefined, 20],
          [false, 30],
        ] as const) {
          const { key, doubleClick, value } = splitterOn(env, {
            panels: thirds(),
            resetOnDoubleClick,
          });
          key("ArrowRight", { shiftKey: true });
          expect(value()).toBe(30);
          doubleClick();
          expect(value()).toBe(expected);
        }
      },
    },
    {
      id: "createSplitter.options.loading",
      says: "with panes that are still loading the page waits, then shows their sizes, and the component's body runs once",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const answer = Promise.withResolvers<readonly SplitterPanel[]>();
        const host = document.createElement("div");
        const page = { bodies: 0 };
        const Panes = () => {
          page.bodies += 1;
          const panels = createMemo(() => answer.promise);
          const { sizes } = library.createSplitter({ panels });
          const shown = document.createElement("p");
          insert(shown, () => sizes().join(" "));
          return shown;
        };
        mount(() =>
          onCleanup(
            render(
              () =>
                createComponent(Loading, {
                  fallback: "loading",
                  get children() {
                    return createComponent(Panes, {});
                  },
                }),
              host,
            ),
          ),
        );
        expect(host.textContent).toBe("loading");
        answer.resolve(thirds());
        await answer.promise;
        flush();
        expect(host.textContent).toBe("20 30 50");
        expect(page.bodies).toBe(1);
      },
    },
    {
      id: "createSplitter.options.loading-command",
      says: "a command called while panels or sizes is still loading throws Solid's NotReadyError and changes nothing, and works once it has loaded",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const sizes: readonly SplitterPaneSize[] = [40, 60];
        const panels = [{ defaultSize: 40, collapsible: true }, { defaultSize: 60 }];
        const pending = [Promise.withResolvers<void>(), Promise.withResolvers<void>()] as const;
        for (const [at, { promise, resolve }] of pending.entries()) {
          const calls: unknown[][] = [];
          const splitter = mount(() => {
            const late = <T>(value: T) => createMemo(() => promise.then(() => value));
            const options = at === 0 ? { panels: late(panels) } : { panels, sizes: late(sizes) };
            return library.createSplitter<HTMLElement>(tellingCalls(options, calls));
          });
          for (const command of [
            () => splitter.setSizes([10, 90]),
            () => splitter.collapse(0),
            () => splitter.expand(0),
            () => splitter.toggleCollapse(0),
            () => splitter.reset(0),
          ]) {
            expect(command).toThrow(NotReadyError);
          }
          resolve();
          await expect.poll(() => (flush(), untilLoaded(splitter.sizes))).toEqual([40, 60]);
          expect(calls).toEqual([]);
          splitter.collapse(0);
          flush();
          expect(calls).toEqual([
            ["collapsed", 0, true],
            ["sizes", 0, 100],
          ]);
        }
      },
    },
    {
      id: "createSplitter.options.loading-default",
      says: "a key, a drag, a double click or a command takes the default of step, shiftStep, dir and resetOnDoubleClick while they are still loading, and what they load once they have",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const answer = Promise.withResolvers<void>();
        const read = env.mount(() => {
          const late = <T>(value: T) => createMemo(() => answer.promise.then(() => value));
          return {
            step: late(5),
            shiftStep: late(20),
            dir: late<"rtl">("rtl"),
            resetOnDoubleClick: late(false),
          };
        });
        const { splitter, key, pointer, doubleClick } = splitterOn(env, {
          panels: halves,
          dir: read.dir,
          resetOnDoubleClick: read.resetOnDoubleClick,
        });
        const sizeAfter = (run: () => void) => {
          run();
          env.flush();
          return splitter.sizes()[0];
        };
        const drag = () => {
          pointer("down", 500);
          pointer("up", 600);
        };
        expect(sizeAfter(() => key("ArrowRight"))).toBe(51);
        expect(sizeAfter(drag)).toBe(61);
        expect(sizeAfter(doubleClick)).toBe(50);
        const stepping = env.mount(() =>
          env.library.createSplitter<HTMLElement>({
            panels: halves,
            step: read.step,
            shiftStep: read.shiftStep,
          }),
        );
        stepping.reset(0);
        stepping.setSizes([30, 70]);
        stepping.reset(0);
        env.flush();
        expect(stepping.sizes()).toEqual([50, 50]);

        answer.resolve();
        await expect.poll(() => (env.flush(), untilLoaded(read.dir))).toBe("rtl");
        expect(sizeAfter(() => key("ArrowRight"))).toBe(49);
        expect(sizeAfter(drag)).toBe(39);
        expect(sizeAfter(doubleClick)).toBe(39);
      },
    },
    {
      id: "createSplitter.callbacks.untracked",
      says: "a callback that reads a signal is not run again by it, and raises no diagnostic when a handle turned off ends a drag",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [name, setName] = env.createSignal("first");
        const [disabled, setDisabled] = env.createSignal(false);
        const told: string[] = [];
        const tell = (what: string) => () => void told.push(`${what} ${name()}`);
        const { pointer, splitter } = splitterOn(
          env,
          {
            panels: [{ defaultSize: 50, collapsible: true }, halves[1]],
            onResizeStart: tell("start"),
            onResizeEnd: tell("end"),
            onSizeChange: tell("sizes"),
            onCollapseChange: tell("collapsed"),
          },
          { disabled },
        );
        pointer("down", 500);
        pointer("move", 510);
        await twoFrames();
        setDisabled(true);
        env.flush();
        splitter.collapse(0);
        env.flush();
        setName("second");
        env.flush();
        expect(told).toEqual([
          "start first",
          "sizes first",
          "end first",
          "collapsed first",
          "sizes first",
        ]);
      },
    },
    {
      id: "createSplitter.server.no-browser-read",
      says: "on the server gives the default sizes and the props of a handle without reading the browser",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const result: { sizes?: unknown; value?: number; tabindex?: number } = {};
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const splitter = library.createSplitter({
              panels: [{ defaultSize: 30, min: 10 }, { defaultSize: 70 }],
            });
            const props = splitter.getHandleProps({ index: 0 });
            result.sizes = splitter.sizes();
            result.value = props["aria-valuenow"];
            result.tabindex = props.tabindex;
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(result).toEqual({ sizes: [30, 70], value: 30, tabindex: 0 });
      },
    },
  ],
};
