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
  contentSize,
  halfway,
  type Make,
  rendered,
  runningTransition,
  sizeOf,
  slow,
} from "#/tests/support/collapse-panel.tsx";
import { attached, engineWait, settled, stylesheetArrives } from "#/tests/support/dom.ts";

const linear = { transitionDuration: slow, transitionTimingFunction: "linear" };
const restStyle = {
  entered: "box-sizing: border-box;",
  exited: "box-sizing: border-box; {axis}: 0px; overflow: hidden; display: none;",
} as const;

const paddings = { height: 3 + 7, width: 5 + 11 } as const;
const automaticDuration = { height: 249, width: 294 } as const;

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

  test.for([
    { moves: "opens", next: true },
    { moves: "closes", next: false },
  ])("a component removed while it $moves runs no end callback", async ({ next }) => {
    const host = attached(document.createElement("div"));
    const ends: number[] = [];
    const [expanded, setExpanded] = createSignal(!next);
    const [shown, setShown] = createSignal(true);
    function Panel() {
      const collapse = make({ expanded, ...linear, onTransitionEnd: () => ends.push(1) });
      return (
        <div {...collapse.getCollapseProps()}>
          <Content />
        </div>
      );
    }
    onTestFinished(
      render(
        () => (
          <Show when={shown()}>
            <Panel />
          </Show>
        ),
        host,
      ),
    );
    setExpanded(next);
    flush();
    await transitionRuns(() => host.firstElementChild as HTMLElement);
    setShown(false);
    flush();
    await settled();
    await settled();
    expect(ends).toEqual([]);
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

  test("a toggle before the panel mounts settles at once, and the panel mounts at rest", async () => {
    for (const next of [true, false]) {
      const ends: string[] = [];
      const [expanded, setExpanded] = createSignal(!next);
      const [version, setVersion] = createSignal(0);
      const { state, panel } = shownPanel(
        make,
        { expanded, ...linear, onTransitionEnd: () => ends.push(state()) },
        version,
      );
      setExpanded(next);
      flush();
      expect(state()).toBe(restOf(next));
      await expect.poll(() => ends, engineWait).toEqual([restOf(next)]);
      setVersion(1);
      flush();
      expect(panel().getAttribute("style")).toBe(restStyleOf(axis, next));
      expect([panel().ariaHidden, panel().inert]).toEqual([String(!next), !next]);
      expect(ends).toHaveLength(1);
    }
  });

  test("a panel that mounts in the batch that expands it opens with a transition", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const { state, panel } = shownPanel(make, { expanded, ...linear }, () => Number(expanded()));
    setExpanded(true);
    flush();
    await transitionRuns(panel);
    expect(state()).toBe("entering");
  });

  test("a panel reopened as its close ends opens from 0 and ends once", async () => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(true);
    const { state, states, panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionEnd: () => ends.push(state()),
    });
    setExpanded(false);
    flush();
    const closing = await halfway(panel, axis);
    closing.finish();
    setExpanded(true);
    flush();
    const opening = await halfway(panel, axis);
    expect(sizeOf(panel, axis)).toBeCloseTo(contentSize[axis] / 2, 0);
    expect(ends).toEqual([]);
    opening.finish();
    await expect.poll(() => ends, engineWait).toEqual(["entered"]);
    expect(states).toEqual(["entered", "exiting", "entering", "entered"]);
  });

  test("a padded content-box panel moves to its content's size and settles once each way", async () => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const { state, panel } = rendered(
      make,
      { expanded, ...linear, onTransitionEnd: () => ends.push(state()) },
      () => ({ style: { "box-sizing": "content-box", padding: "3px 5px 7px 11px" } }),
    );
    setExpanded(true);
    flush();
    const opening = await halfway(panel, axis);
    expect(panel.style[axis]).toBe(`${contentSize[axis]}px`);
    opening.finish();
    await expect.poll(() => ends, engineWait).toEqual(["entered"]);
    expect([panel.style.boxSizing, panel.style[axis]]).toEqual(["content-box", ""]);
    const open = sizeOf(panel, axis);
    setExpanded(false);
    flush();
    const closing = await halfway(panel, axis);
    expect(sizeOf(panel, axis)).toBeCloseTo(paddings[axis] + (open - paddings[axis]) / 2, 0);
    closing.finish();
    await expect.poll(() => ends, engineWait).toEqual(["entered", "exited"]);
  });

  test("a padded border-box panel opens to its content and its padding", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const { panel } = rendered(make, { expanded, ...linear }, () => ({
      style: { padding: "3px 5px 7px 11px" },
    }));
    setExpanded(true);
    flush();
    await transitionRuns(() => panel);
    expect(panel.style[axis]).toBe(`${contentSize[axis] + paddings[axis]}px`);
  });

  test("a panel given no duration and no timing eases for a time that follows its size", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const { panel } = rendered(make, { expanded });
    setExpanded(true);
    flush();
    const transition = await halfway(panel, axis);
    const timing = transition.effect?.getTiming();
    expect([timing?.duration, timing?.easing]).toEqual([automaticDuration[axis], "ease"]);
    transition.cancel();
  });

  test("a moving panel is a block that hides what does not fit", async () => {
    for (const next of [true, false]) {
      const [expanded, setExpanded] = createSignal(!next);
      const { panel } = rendered(make, { expanded, ...linear });
      setExpanded(next);
      flush();
      await transitionRuns(() => panel);
      const { display, overflow } = getComputedStyle(panel);
      expect([display, overflow]).toEqual(["block", "hidden"]);
    }
  });

  test("a panel with nothing in it closes without a moment of exiting", async () => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(true);
    const { state, states, panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionEnd: () => ends.push(state()),
    });
    panel.style[axis] = "0px";
    panel.replaceChildren();
    setExpanded(false);
    flush();
    await expect.poll(() => ends, engineWait).toEqual(["exited"]);
    expect(states).toEqual(["entered", "exited"]);
  });

  test("another transition that runs on the panel does not keep it from settling", async () => {
    stylesheetArrives(`* { transition: opacity ${slow}ms linear !important; }`);
    const [expanded, setExpanded] = createSignal(true);
    const { state, panel } = rendered(make, { expanded, ...linear });
    expect(getComputedStyle(panel).opacity).toBe("1");
    panel.style.opacity = "0";
    await expect.poll(() => panel.getAnimations(), engineWait).toHaveLength(1);
    setExpanded(false);
    flush();
    await expect.poll(state, engineWait).toBe("exited");
  });

  test("an engine that cannot list animations settles the panel when its transition ends", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const { state, panel } = rendered(make, { expanded, ...linear });
    Object.defineProperty(panel, "getAnimations", { value: undefined });
    setExpanded(true);
    flush();
    await expect.poll(() => panel.style[axis], engineWait).toBe(`${contentSize[axis]}px`);
    await settled();
    expect(state()).toBe("entering");
    for (const animation of document.getAnimations()) animation.finish();
    await expect.poll(state, engineWait).toBe("entered");
  });

  test("a cancelled transition of the content or of another property does not settle a panel whose own transition has just finished", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const { state, panel } = rendered(make, { expanded, ...linear });
    setExpanded(true);
    flush();
    const transition = await halfway(panel, axis);
    await settled();
    await settled();
    transition.finish();
    for (const [target, propertyName] of [
      [panel.firstElementChild, axis],
      [panel, "opacity"],
    ] as const) {
      const cancelled = new TransitionEvent("transitioncancel", { propertyName, bubbles: true });
      target?.dispatchEvent(cancelled);
      flush();
      expect(state()).toBe("entering");
    }
    await expect.poll(state, engineWait).toBe("entered");
  });

  test("a panel that is a span opens with a transition", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const host = attached(document.createElement("div"));
    const [spreads, setSpreads] = createSignal(true, { ownedWrite: true });
    const collapse = mount(() => {
      onCleanup(() => setSpreads(false));
      return make({ expanded, ...linear });
    });
    onTestFinished(
      render(
        () => (
          <span {...(spreads() ? collapse.getCollapseProps() : {})}>
            <Content />
          </span>
        ),
        host,
      ),
    );
    const panel = host.querySelector("span");
    if (panel === null) throw new Error("the panel did not render");
    setExpanded(true);
    flush();

    await transitionRuns(() => panel);
    expect(panel.style[axis]).toBe(`${contentSize[axis]}px`);
  });

  test("a panel closed as its opening is cancelled still moves shut and ends once", async () => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const { state, states, panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionEnd: () => ends.push(state()),
    });
    setExpanded(true);
    flush();
    const opening = await halfway(panel, axis);
    await settled();
    setExpanded(false);
    flush();
    opening.cancel();
    (await halfway(panel, axis)).finish();
    await expect.poll(state, engineWait).toBe("exited");
    await settled();
    expect(states).toEqual(["exited", "entering", "exiting", "exited"]);
    expect(ends).toEqual(["exited"]);
  });

  test("a panel closed as its opening ends moves shut and ends once", async () => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const { state, states, panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionEnd: () => ends.push(state()),
    });
    setExpanded(true);
    flush();
    const opening = await halfway(panel, axis);
    opening.finish();
    setExpanded(false);
    flush();
    (await halfway(panel, axis)).finish();
    await expect.poll(() => ends, engineWait).toEqual(["exited"]);
    expect(states).toEqual(["exited", "entering", "exiting", "exited"]);
  });

  test("content that grew while the panel opened settles when transitions go off at its end", async () => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const off = attached(document.createElement("style"), document.head);
    onTestFinished(() => off.remove());
    const { panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionEnd: () => {
        off.textContent = "* { transition: none !important; }";
        ends.push(panel.style[axis]);
      },
    });
    setExpanded(true);
    flush();
    const opening = await halfway(panel, axis);
    await settled();
    const grown = `${contentSize[axis] + 60}px`;
    (panel.firstElementChild as HTMLElement).style[axis] = grown;
    opening.finish();
    await expect.poll(() => ends, engineWait).toEqual([grown, ""]);
    expect(panel.getAttribute("style")).toBe(restStyleOf(axis, true));
  });

  test("a panel element replaced before its size is set still moves", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const [version, setVersion] = createSignal(1);
    const { state, panel } = shownPanel(make, { expanded, ...linear }, version);
    setExpanded(true);
    flush();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(state()).toBe("entering");
    setVersion(2);
    flush();
    await transitionRuns(panel);
    expect(state()).toBe("entering");
  });
});
