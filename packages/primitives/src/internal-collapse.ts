import { createEffect, createMemo, createSignal, onCleanup, onFlush, untrack } from "solid-js";
import { access, accessUntracked } from "#/src/internal-access.ts";
import { viewOf } from "#/src/internal-node.ts";
import type { CollapseOptions, CollapseReturn, CollapseState, CollapseStyle } from "#/src/types.ts";

type CollapseAxis = "height" | "width";
type Settled = Extract<CollapseState, "entered" | "exited">;
type Stage =
  | { state: Settled; styles?: CollapseStyle }
  | { state: Exclude<CollapseState, Settled>; styles: CollapseStyle };

function autoDuration(size: number): number {
  const constant = size / 36;
  return Math.round((4 + 15 * constant ** 0.25 + constant / 5) * 10);
}

function paddingOutsideSize(element: HTMLElement, axis: CollapseAxis): number {
  const style = viewOf(element)?.getComputedStyle(element);
  if (style?.boxSizing !== "content-box") return 0;
  return axis === "height"
    ? Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom)
    : Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
}

function measure(element: HTMLElement, axis: CollapseAxis): number {
  const padding = paddingOutsideSize(element, axis);
  return Math.max(0, (axis === "height" ? element.scrollHeight : element.scrollWidth) - padding);
}

function sized(axis: CollapseAxis, pixels: number): CollapseStyle {
  const size = pixels === 0 ? 0 : `${pixels}px`;
  return axis === "height" ? { height: size } : { width: size };
}

function transitionStyle(axis: CollapseAxis, duration: number, timing: string): CollapseStyle {
  return { transition: `${axis} ${duration}ms ${timing}, opacity ${duration}ms ${timing}` };
}

function isTransitioning(element: HTMLElement, axis: CollapseAxis): boolean {
  if (typeof element.getAnimations !== "function") return true;
  return element
    .getAnimations()
    .some(
      (animation) => "transitionProperty" in animation && animation.transitionProperty === axis,
    );
}

export function createCollapseAxis(axis: CollapseAxis, options: CollapseOptions): CollapseReturn {
  const panel: { element?: HTMLElement } = {};
  const frame: { cancel?: () => void } = {};
  const [stage, setStage] = createSignal<Stage>({
    state: untrack(() => access(options.expanded)) ? "entered" : "exited",
  });

  const stylesOf = (current: Stage): CollapseStyle => {
    if (current.styles !== undefined) return current.styles;
    if (current.state === "entered") return {};
    const hidden: CollapseStyle = access(options.keepMounted) ? {} : { display: "none" };
    return { ...sized(axis, 0), overflow: "hidden", ...hidden };
  };

  const restyle = (state: CollapseState, patch: CollapseStyle) => {
    setStage((previous) => ({ state, styles: { ...stylesOf(previous), ...patch } }));
  };

  const ended = () => onFlush(() => options.onTransitionEnd?.());

  const settle = (state: Settled) => {
    setStage({ state });
    ended();
  };

  const onNextFrame = (run: (element: HTMLElement) => void) => {
    const view = panel.element === undefined ? null : viewOf(panel.element);
    if (view === null) return;
    const id = view.requestAnimationFrame(() => {
      frame.cancel = undefined;
      if (panel.element !== undefined) run(panel.element);
    });
    frame.cancel = () => {
      frame.cancel = undefined;
      view.cancelAnimationFrame(id);
    };
  };

  const settleUnlessTransitioning = (element: HTMLElement) => {
    if (stage().styles === undefined || isTransitioning(element, axis)) return;
    settle(access(options.expanded) ? "entered" : "exited");
  };

  const transitionOver = (size: number): CollapseStyle =>
    transitionStyle(
      axis,
      access(options.transitionDuration) ?? autoDuration(size),
      access(options.transitionTimingFunction) ?? "ease",
    );

  const enter = () => {
    restyle("entering", { "will-change": axis, display: "block", overflow: "hidden" });
    onNextFrame((element) => {
      const size = measure(element, axis);
      if (size === 0) {
        settle("entered");
        return;
      }
      restyle("entering", { ...transitionOver(size), ...sized(axis, size) });
      onNextFrame(settleUnlessTransitioning);
    });
  };

  const exit = (element: HTMLElement) => {
    const size = measure(element, axis);
    if (size === 0) {
      settle("exited");
      return;
    }
    restyle("exiting", { ...transitionOver(size), "will-change": axis, ...sized(axis, size) });
    onNextFrame(() => {
      restyle("exiting", { ...sized(axis, 0), overflow: "hidden" });
      onNextFrame(settleUnlessTransitioning);
    });
  };

  onCleanup(() => {
    panel.element = undefined;
  });

  createEffect(
    () => access(options.expanded),
    (expanded) => {
      const animated = accessUntracked(options.transitionDuration) !== 0;
      if (animated) untrack(() => options.onTransitionStart?.());
      const settled = expanded ? "entered" : "exited";
      if (panel.element === undefined) settle(settled);
      onNextFrame((element) => {
        if (!animated) settle(settled);
        else if (expanded) enter();
        else exit(element);
      });
      return () => frame.cancel?.();
    },
    { defer: true },
  );

  const handleTransitionCancel = (event: TransitionEvent): void => {
    const { element } = panel;
    if (element === undefined || frame.cancel !== undefined) return;
    if (event.target === element && event.propertyName === axis) settleUnlessTransitioning(element);
  };

  const handleTransitionEnd = (event: TransitionEvent): void => {
    const { element } = panel;
    const { styles } = stage();
    if (element === undefined || styles === undefined) return;
    if (event.target !== element || event.propertyName !== axis) return;
    const expanded = access(options.expanded);
    if (styles[axis] === 0) {
      if (!expanded) settle("exited");
      return;
    }
    if (!expanded) return;
    const target = sized(axis, measure(element, axis));
    if (styles[axis] === target[axis]) {
      settle("entered");
      return;
    }
    restyle("entered", target);
    ended();
    if (frame.cancel === undefined) onNextFrame(settleUnlessTransitioning);
  };

  return {
    state: createMemo(() => stage().state),
    getCollapseProps: (input) => {
      const expanded = access(options.expanded);
      return {
        "aria-hidden": expanded ? "false" : "true",
        inert: !expanded,
        ref: (element) => {
          if (panel.element === element) return;
          if (frame.cancel === undefined && untrack(stage).styles !== undefined) {
            onNextFrame(settleUnlessTransitioning);
          }
          panel.element = element;
          input?.ref?.(element);
        },
        onTransitionEnd: handleTransitionEnd,
        onTransitionCancel: handleTransitionCancel,
        style: { "box-sizing": "border-box", ...input?.style, ...stylesOf(stage()) },
      };
    },
  };
}
