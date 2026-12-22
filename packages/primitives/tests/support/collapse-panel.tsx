import { type JSX, render } from "@solidjs/web";
import { createSignal, onCleanup } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type { CollapseOptions, CollapsePropsInput, CollapseReturn } from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { attached, engineWait, stylesheetArrives } from "#/tests/support/dom.ts";

export type Axis = "height" | "width";
export type Make = (options: CollapseOptions) => CollapseReturn;

export const contentSize = { height: 120, width: 240 } as const;
export const slow = 10_000;

export function Content(): JSX.Element {
  return <div style={{ height: `${contentSize.height}px`, width: `${contentSize.width}px` }} />;
}

export function rendered(
  make: Make,
  options: CollapseOptions,
  input: () => CollapsePropsInput = () => ({}),
) {
  const host = attached(document.createElement("div"));
  const [spreads, setSpreads] = createSignal(true, { ownedWrite: true });
  const { collapse, states } = mount(() => {
    const created = make(options);
    onCleanup(() => setSpreads(false));
    return { collapse: created, states: watch(created.state) };
  });
  onTestFinished(
    render(
      () => (
        <div {...(spreads() ? collapse.getCollapseProps(input()) : {})}>
          <Content />
        </div>
      ),
      host,
    ),
  );
  const panel = host.firstElementChild;
  if (!(panel instanceof HTMLElement)) throw new Error("the panel did not render");
  return { state: collapse.state, states, panel };
}

export function runningTransition(panel: HTMLElement, axis: Axis): CSSTransition | undefined {
  return panel
    .getAnimations()
    .filter((animation) => animation instanceof CSSTransition)
    .find((transition) => transition.transitionProperty === axis);
}

export async function halfway(panel: HTMLElement, axis: Axis): Promise<CSSTransition> {
  await expect.poll(() => runningTransition(panel, axis), engineWait).toBeDefined();
  const transition = runningTransition(panel, axis);
  if (transition === undefined) throw new Error(`no ${axis} transition runs`);
  transition.pause();
  transition.currentTime = Number(transition.effect?.getComputedTiming().duration) / 2;
  return transition;
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

export const sizeOf = (panel: HTMLElement, axis: Axis) => panel.getBoundingClientRect()[axis];

export function testsTheCollapseOf(make: Make, axis: Axis): void {
  const size = contentSize[axis];
  const linear = { transitionDuration: slow, transitionTimingFunction: "linear" };

  test("opening moves the size from 0 through the sizes between to the content's, then lets go of it", async () => {
    const calls: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const { state, states, panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionStart: () => calls.push("start"),
      onTransitionEnd: () => calls.push(`end ${state()} "${panel.style[axis]}"`),
    });
    expect([panel.style.display, panel.ariaHidden, panel.inert]).toEqual(["none", "true", true]);
    setExpanded(true);
    flush();
    expect([state(), panel.style.display]).toEqual(["exited", "none"]);
    const transition = await halfway(panel, axis);
    expect(state()).toBe("entering");
    expect([panel.style.boxSizing, panel.style.willChange]).toEqual(["border-box", axis]);
    expect(sizeOf(panel, axis)).toBeCloseTo(size / 2, 0);
    transition.finish();
    await expect.poll(state, engineWait).toBe("entered");
    expect(panel.getAttribute("style")).toBe("box-sizing: border-box;");
    expect([panel.ariaHidden, panel.inert]).toEqual(["false", false]);
    expect(states).toEqual(["exited", "entering", "entered"]);
    expect(calls).toEqual(["start", 'end entered ""']);
  });

  test("closing keeps the panel displayed until its size reaches 0", async () => {
    const calls: string[] = [];
    const [expanded, setExpanded] = createSignal(true);
    const { state, states, panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionStart: () => calls.push("start"),
      onTransitionEnd: () => calls.push(`end ${state()} ${panel.style.display}`),
    });
    const open = sizeOf(panel, axis);
    setExpanded(false);
    flush();
    expect([state(), panel.style.display]).toEqual(["entered", ""]);
    const transition = await halfway(panel, axis);
    expect(state()).toBe("exiting");
    expect(panel.style.display).toBe("");
    expect(sizeOf(panel, axis)).toBeCloseTo(open / 2, 0);
    transition.finish();
    await expect.poll(state, engineWait).toBe("exited");
    expect(panel.style.display).toBe("none");
    expect(states).toEqual(["entered", "exiting", "exited"]);
    expect(calls).toEqual(["start", "end exited none"]);
  });

  test("a duration of 0 settles both ways with no transition and one end call each", async () => {
    const calls: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const { state, states, panel } = rendered(make, {
      expanded,
      transitionDuration: 0,
      onTransitionStart: () => calls.push("start"),
      onTransitionEnd: () => calls.push("end"),
    });
    setExpanded(true);
    flush();
    await expect.poll(() => calls, engineWait).toEqual(["end"]);
    expect([state(), panel.style.display, panel.style[axis]]).toEqual(["entered", "", ""]);
    setExpanded(false);
    flush();
    await expect.poll(() => calls, engineWait).toEqual(["end", "end"]);
    expect([state(), panel.style.display]).toEqual(["exited", "none"]);
    expect(states).toEqual(["exited", "entered", "exited"]);
  });

  test("a page rule that turns transitions off settles the panel both ways", async () => {
    stylesheetArrives("* { transition: none !important; }");
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const { state } = rendered(make, {
      expanded,
      ...linear,
      onTransitionEnd: () => ends.push(state()),
    });
    setExpanded(true);
    flush();
    await expect.poll(state, engineWait).toBe("entered");
    setExpanded(false);
    flush();
    await expect.poll(state, engineWait).toBe("exited");
    expect(ends).toEqual(["entered", "exited"]);
  });

  test("toggles that share a frame settle on the last one", async () => {
    for (const [initially, toggles] of [
      [false, [true, false]],
      [true, [false, true]],
      [false, [true, false, true]],
      [true, [false, true, false]],
    ] as const) {
      const ends: string[] = [];
      const [expanded, setExpanded] = createSignal<boolean>(initially);
      const { state, panel } = rendered(make, {
        expanded,
        transitionDuration: 20,
        onTransitionEnd: () => ends.push(state()),
      });
      for (const next of toggles) {
        setExpanded(next);
        flush();
      }
      const last = toggles.at(-1) === true ? "entered" : "exited";
      await expect.poll(() => ends, engineWait).toEqual([last]);
      expect(panel.style.display).toBe(last === "entered" ? "" : "none");
      expect(panel.style.transition).toBe("");
    }
  });

  test("a toggle back while the panel moves turns it round from where it is", async () => {
    const [expanded, setExpanded] = createSignal(false);
    const { state, states, panel } = rendered(make, { expanded, ...linear });
    setExpanded(true);
    flush();
    const opening = await halfway(panel, axis);
    setExpanded(false);
    flush();
    await expect.poll(() => opening.playState, engineWait).toBe("idle");
    const closing = await halfway(panel, axis);
    expect(state()).toBe("exiting");
    expect(sizeOf(panel, axis)).toBeCloseTo(size / 4, 0);
    closing.finish();
    await expect.poll(state, engineWait).toBe("exited");
    expect(states).toEqual(["exited", "entering", "exiting", "exited"]);
  });

  test("content that grows while the panel opens is followed by a second transition", async () => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const { state, panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionEnd: () => ends.push(panel.style[axis]),
    });
    setExpanded(true);
    flush();
    const first = await halfway(panel, axis);
    const content = panel.firstElementChild;
    if (!(content instanceof HTMLElement)) throw new Error("the content did not render");
    content.style[axis] = `${size + 60}px`;
    first.finish();
    await expect.poll(() => ends, engineWait).toEqual([`${size + 60}px`]);
    expect(state()).toBe("entered");
    (await halfway(panel, axis)).finish();
    await expect.poll(() => ends, engineWait).toEqual([`${size + 60}px`, ""]);
    expect(panel.getAttribute("style")).toBe("box-sizing: border-box;");
  });

  test("a transitionend of the content, of another property, or of a panel at rest changes nothing", async () => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const { state, panel } = rendered(make, {
      expanded,
      ...linear,
      onTransitionEnd: () => ends.push(state()),
    });
    const ended = (target: Element | null, propertyName: string) => {
      target?.dispatchEvent(new TransitionEvent("transitionend", { propertyName, bubbles: true }));
      flush();
    };
    setExpanded(true);
    flush();
    const transition = await halfway(panel, axis);
    ended(panel.firstElementChild, axis);
    ended(panel, axis === "height" ? "width" : "height");
    expect([state(), ends]).toEqual(["entering", []]);
    transition.finish();
    await expect.poll(() => ends, engineWait).toEqual(["entered"]);
    ended(panel, axis);
    expect(panel.getAttribute("style")).toBe("box-sizing: border-box;");
    expect(ends).toEqual(["entered"]);
  });

  test("the consumer's ref takes the panel once and its style sits between the base and the panel's own", async () => {
    const refs: HTMLElement[] = [];
    const [expanded, setExpanded] = createSignal(false);
    const { state, panel } = rendered(make, { expanded, transitionDuration: 20 }, () => ({
      ref: (element) => refs.push(element),
      style: { "box-sizing": "content-box", color: "red", display: "flex" },
    }));
    expect([panel.style.boxSizing, panel.style.display]).toEqual(["content-box", "none"]);
    setExpanded(true);
    flush();
    await expect.poll(state, engineWait).toBe("entered");
    expect([panel.style.color, panel.style.display]).toEqual(["red", "flex"]);
    expect(refs).toEqual([panel]);
  });

  test("keepMounted shows and hides a closed panel as it changes", async () => {
    const [expanded, setExpanded] = createSignal(true);
    const [keepMounted, setKeepMounted] = createSignal(false);
    const ends: string[] = [];
    const { state, panel } = rendered(make, {
      expanded,
      keepMounted,
      transitionDuration: 20,
      onTransitionEnd: () => ends.push(state()),
    });
    setExpanded(false);
    flush();
    await expect.poll(() => ends, engineWait).toEqual(["exited"]);
    for (const [kept, display] of [
      [true, ""],
      [false, "none"],
    ] as const) {
      setKeepMounted(kept);
      flush();
      expect([panel.style.display, panel.style[axis]]).toEqual([display, "0px"]);
    }
  });

  test("a panel disposed before its next frame runs nothing more", async () => {
    const ends: string[] = [];
    const [expanded, setExpanded] = createSignal(false);
    rendered(make, { expanded, transitionDuration: 0, onTransitionEnd: () => ends.push("end") });
    setExpanded(true);
    flush();
    unmount();
    await nextFrame();
    await nextFrame();
    expect(ends).toEqual([]);
  });

  test("a change of an option other than expanded starts nothing", () => {
    const starts: string[] = [];
    const [duration, setDuration] = createSignal(200);
    rendered(make, {
      expanded: false,
      transitionDuration: duration,
      onTransitionStart: () => starts.push("start"),
    });
    setDuration(300);
    flush();
    expect(starts).toEqual([]);
  });
}
