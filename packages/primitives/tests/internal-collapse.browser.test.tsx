import { render } from "@solidjs/web";
import { createSignal, onCleanup, Show } from "solid-js";
import { describe, expect, onTestFinished, test } from "vite-plus/test";
import {
  type CollapseOptions,
  type CollapseReturn,
  createCollapse,
  createHorizontalCollapse,
} from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import {
  type Axis,
  Content,
  type Make,
  rendered,
  runningTransition,
  slow,
} from "#/tests/support/collapse-panel.tsx";
import { attached, engineWait, settled, stylesheetArrives } from "#/tests/support/dom.ts";

const linear = { transitionDuration: slow, transitionTimingFunction: "linear" };
const restStyle = {
  entered: "box-sizing: border-box;",
  exited: "box-sizing: border-box; {axis}: 0px; overflow: hidden; display: none;",
} as const;

const restOf = (expanded: boolean) => (expanded ? "entered" : "exited");
const restStyleOf = (axis: Axis, expanded: boolean) =>
  restStyle[restOf(expanded)].replace("{axis}", axis);

function shownPanel(make: Make, options: CollapseOptions, version: () => number) {
  const host = attached(document.createElement("div"));
  const [spreads, setSpreads] = createSignal(true, { ownedWrite: true });
  const collapse: CollapseReturn = mount(() => {
    onCleanup(() => setSpreads(false));
    return make(options);
  });
  onTestFinished(
    render(
      () => (
        <Show when={version()} keyed>
          <div {...(spreads() ? collapse.getCollapseProps() : {})}>
            <Content />
          </div>
        </Show>
      ),
      host,
    ),
  );
  const panel = (): HTMLElement => {
    const element = host.firstElementChild;
    if (!(element instanceof HTMLElement)) throw new Error("the panel did not render");
    return element;
  };
  return { state: collapse.state, panel };
}

describe.for([
  { axis: "height", make: createCollapse },
  { axis: "width", make: createHorizontalCollapse },
] as const)("$axis", ({ axis, make }) => {
  const transitionRuns = (panel: () => HTMLElement) =>
    expect.poll(() => runningTransition(panel(), axis), engineWait).toBeDefined();

  test("a toggle reads a signal's duration and callbacks that read signals without a diagnostic", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const [duration] = createSignal(20);
    const [name] = createSignal("panel");
    const calls: string[] = [];
    const { panel } = rendered(make, {
      expanded,
      transitionDuration: duration,
      onTransitionStart: () => calls.push(`${name()} starts`),
      onTransitionEnd: () => calls.push(`${name()} ends`),
    });
    setExpanded(true);
    flush();
    expect(calls).toEqual(["panel starts"]);
    await expect.poll(() => calls, engineWait).toEqual(["panel starts", "panel ends"]);
    expect(panel.getAttribute("style")).toBe(restStyleOf(axis, true));
  });

  const cuts = [
    {
      cut: "an ancestor stops being displayed",
      apply: (panel: HTMLElement) => panel.parentElement?.style.setProperty("display", "none"),
    },
    {
      cut: "a page rule turns transitions off",
      apply: () => stylesheetArrives("* { transition: none !important; }"),
    },
  ];
  test.for(
    cuts.flatMap((cut) => [
      { ...cut, moves: "opens", next: true },
      { ...cut, moves: "closes", next: false },
    ]),
  )("a panel settles when $cut while it $moves", async ({ apply, next }) => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(!next);
    const { state, panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionEnd: () => ends.push(state()),
    });
    setExpanded(next);
    flush();
    await transitionRuns(() => panel);
    await settled();
    apply(panel);
    await expect.poll(state, engineWait).toBe(restOf(next));
    expect(panel.getAttribute("style")).toBe(restStyleOf(axis, next));
    await settled();
    expect(ends).toEqual([restOf(next)]);
  });

  test("a panel element that replaces a moving one settles both ways", async () => {
    for (const next of [true, false]) {
      const ends: string[] = [];
      const [expanded, setExpanded] = createSignal(!next);
      const [version, setVersion] = createSignal(1);
      const { state, panel } = shownPanel(
        make,
        { expanded, ...linear, onTransitionEnd: () => ends.push(state()) },
        version,
      );
      const first = panel();
      setExpanded(next);
      flush();
      await transitionRuns(panel);
      await settled();
      setVersion(2);
      flush();
      expect(panel()).not.toBe(first);
      await expect.poll(state, engineWait).toBe(restOf(next));
      expect(panel().getAttribute("style")).toBe(restStyleOf(axis, next));
      await settled();
      expect(ends).toEqual([restOf(next)]);
    }
  });
});
