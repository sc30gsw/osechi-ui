import { type Accessor, createEffect, createSignal, untrack } from "solid-js";
import { access } from "#/src/internal-access.ts";
import { viewOf } from "#/src/internal-node.ts";
import type { CollapseOptions, CollapseReturn, CollapseState, CollapseStyle } from "#/src/types.ts";

type CollapseAxis = "height" | "width";

function autoDuration(size: number): number {
  if (size <= 0) return 0;
  const constant = size / 36;
  return Math.round((4 + 15 * constant ** 0.25 + constant / 5) * 10);
}

function measure(element: HTMLElement | undefined, axis: CollapseAxis): number {
  if (element === undefined) return 0;
  return axis === "height" ? element.scrollHeight : element.scrollWidth;
}

function collapsedStyles(axis: CollapseAxis, keepMounted: boolean): CollapseStyle {
  return {
    [axis]: 0,
    overflow: "hidden",
    ...(keepMounted ? {} : { display: "none" }),
  };
}

function transitionStyle(
  axis: CollapseAxis,
  size: number,
  duration: number | undefined,
  timing: string,
): CollapseStyle {
  return {
    transition: `${axis} ${duration ?? autoDuration(size)}ms ${timing}, opacity ${duration ?? autoDuration(size)}ms ${timing}`,
  };
}

function baseStyles(axis: CollapseAxis, expanded: boolean, keepMounted: boolean): CollapseStyle {
  return expanded ? {} : collapsedStyles(axis, keepMounted);
}

export function createCollapseAxis(axis: CollapseAxis, options: CollapseOptions): CollapseReturn {
  const elementRef: { current: HTMLElement | undefined } = { current: undefined };
  const transition = { id: 0 };

  const [overrideState, setState] = createSignal<CollapseState | undefined>(undefined);
  const [overrideStyles, setStyles] = createSignal<CollapseStyle | undefined>(undefined);

  const state: Accessor<CollapseState> = () =>
    overrideState() ?? (access(options.expanded) ? "entered" : "exited");
  const styles = (): CollapseStyle =>
    overrideStyles() ??
    baseStyles(axis, access(options.expanded), access(options.keepMounted) ?? false);

  const mergeStyles = (patch: CollapseStyle) => {
    setStyles((previous) => ({
      ...(previous ??
        baseStyles(
          axis,
          untrack(() => access(options.expanded)),
          untrack(() => access(options.keepMounted)) ?? false,
        )),
      ...patch,
    }));
  };

  createEffect(
    () => access(options.expanded),
    (expanded) => {
      transition.id += 1;
      const currentId = transition.id;
      const isCurrent = () => transition.id === currentId;
      const duration = untrack(() => access(options.transitionDuration));
      const timing = untrack(() => access(options.transitionTimingFunction)) ?? "ease";
      const keepMounted = untrack(() => access(options.keepMounted)) ?? false;

      if (duration !== 0) {
        untrack(() => options.onTransitionStart)?.();
      }

      const node = elementRef.current;
      const view = node === undefined ? null : viewOf(node);
      if (view === null) return undefined;

      const frame = { pending: 0 };
      const schedule = (callback: () => void) => {
        frame.pending = view.requestAnimationFrame(() => {
          frame.pending = 0;
          if (!isCurrent() || elementRef.current === undefined) return;
          callback();
        });
      };

      if (expanded) {
        schedule(() => {
          setState("entering");
          mergeStyles({ willChange: axis, display: "block", overflow: "hidden" });
          schedule(() => {
            const size = measure(elementRef.current, axis);
            if (size <= 0) {
              setStyles({});
              setState("entered");
              untrack(() => options.onTransitionEnd)?.();
              return;
            }
            mergeStyles({
              ...transitionStyle(axis, size, duration, timing),
              [axis]: `${size}px`,
            });
          });
        });
      } else {
        schedule(() => {
          setState("exiting");
          const size = measure(elementRef.current, axis);
          if (size <= 0) {
            setStyles(collapsedStyles(axis, keepMounted));
            setState("exited");
            untrack(() => options.onTransitionEnd)?.();
            return;
          }
          mergeStyles({
            ...transitionStyle(axis, size, duration, timing),
            willChange: axis,
            [axis]: `${size}px`,
          });
          schedule(() => {
            mergeStyles({ [axis]: 0, overflow: "hidden" });
          });
        });
      }

      return () => {
        transition.id += 1;
        if (frame.pending !== 0) {
          view.cancelAnimationFrame(frame.pending);
          frame.pending = 0;
        }
      };
    },
    { defer: true },
  );

  const handleTransitionEnd = (event: TransitionEvent): void => {
    const node = elementRef.current;
    if (node === undefined || event.target !== node || event.propertyName !== axis) return;

    const expanded = untrack(() => access(options.expanded));
    const keepMounted = untrack(() => access(options.keepMounted)) ?? false;

    if (expanded) {
      const size = `${measure(node, axis)}px`;
      if (untrack(styles)[axis] === size) {
        setStyles({});
      } else {
        mergeStyles({ [axis]: size });
      }
      setState("entered");
      untrack(() => options.onTransitionEnd)?.();
    } else if (untrack(styles)[axis] === 0) {
      setStyles(collapsedStyles(axis, keepMounted));
      setState("exited");
      untrack(() => options.onTransitionEnd)?.();
    }
  };

  return {
    state,
    getCollapseProps: (input) => {
      const expanded = access(options.expanded);
      return {
        "aria-hidden": !expanded,
        inert: !expanded,
        ref: (element: HTMLElement) => {
          elementRef.current = element;
          input?.ref?.(element);
        },
        onTransitionEnd: handleTransitionEnd,
        style: { boxSizing: "border-box", ...input?.style, ...styles() },
      };
    },
  };
}
