import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, Show, untrack } from "solid-js";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import {
  settledPhase,
  type TransitionCall,
  transitionStart,
  transitionStep,
} from "#/src/transition-states.ts";
import { createTransitionTiming, defaultDuration } from "#/src/transition-timing.ts";
import {
  type TransitionName,
  type TransitionPhase,
  type TransitionStyles,
  transitionStyles,
} from "#/src/transitions.ts";

/** @public */
export type TransitionProps = {
  /** Whether the child is shown: a change runs the enter or the exit transition. */
  mounted: boolean;
  /** A named transition, or the styles of one: its `in` and `out` declarations, the `common` ones of both, and the properties it transitions. */
  transition?: TransitionName | TransitionStyles;
  /** The enter transition's length in milliseconds. */
  duration?: number;
  /** The exit transition's length in milliseconds; `duration` unless given. */
  exitDuration?: number;
  /** `--osechi-ease-smooth` unless given. */
  timingFunction?: string;
  /** Keeps the child in the document while it is not shown, with `display: none`. */
  keepMounted?: boolean;
  /** Milliseconds to wait before the enter transition starts. */
  enterDelay?: number;
  /** Milliseconds to wait before the exit transition starts. */
  exitDelay?: number;
  onEnter?: () => void;
  onEntered?: () => void;
  onExit?: () => void;
  onExited?: () => void;
  /** Renders the child each time it is shown, or once with `keepMounted`; the child reads its style through the accessor, which follows the phase of the transition. Under `prefers-reduced-motion: reduce` the child is shown and hidden with no transition, after any delay. */
  children: (style: () => JSX.CSSProperties) => JSX.Element;
};

const defaults = defaultsOf<TransitionProps>("Transition")({
  transition: "fade",
  duration: defaultDuration,
});

const entersIn = (phase: TransitionPhase) =>
  phase === "entered" || phase === "entering" || phase === "pre-entering";

type TransitionWithoutThemeDefaultsProps = TransitionProps &
  Required<Pick<TransitionProps, "transition" | "duration">>;

type TransitionRun = Omit<TransitionProps, "children" | "transition"> & {
  readonly transition?: TransitionProps["transition"];
  /** Called in place of `onExit` and `onExited` when `mounted` turns `false` before the enter transition drew anything. */
  readonly onLeftUndrawn?: () => void;
};

export function createTransition(props: TransitionRun) {
  const { durationOf, delayOf } = createTransitionTiming(props);
  const atOnce = (mounted: boolean) => durationOf(mounted) === 0 && delayOf(mounted) === undefined;
  const [phase, setPhase] = createSignal<TransitionPhase>(
    settledPhase(untrack(() => props.mounted)),
  );
  const shown = () => (atOnce(props.mounted) ? settledPhase(props.mounted) : phase());

  createEffect(
    () => props.mounted,
    (mounted) => {
      const { handlers, duration, delay } = untrack(() => ({
        handlers: {
          onEnter: props.onEnter,
          onEntered: props.onEntered,
          onExit: props.onExit,
          onExited: props.onExited,
        } satisfies Record<TransitionCall, unknown>,
        duration: durationOf(mounted),
        delay: delayOf(mounted),
      }));
      const instant = duration === 0;
      let run = transitionStart(untrack(phase), mounted, {
        instant,
        delayed: delay !== undefined,
      });
      if (!mounted && run.stage === "rest") untrack(() => props.onLeftUndrawn?.());
      let current = true;
      let frame = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const wait = () => {
        switch (run.stage) {
          case "rest":
            return;
          case "delay":
            timer = setTimeout(advance, delay);
            return;
          case "at-once":
            queueMicrotask(advance);
            return;
          case "first-frame":
          case "second-frame":
            frame = requestAnimationFrame(advance);
            return;
          case "running":
            timer = setTimeout(advance, duration);
            return;
          default: {
            const exhaustive: never = run.stage;
            return exhaustive;
          }
        }
      };
      const advance = () => {
        if (!current) return;
        const { calls, ...next } = transitionStep(run, mounted, instant);
        run = next;
        for (const call of calls) handlers[call]?.();
        if (!current) return;
        setPhase(run.phase);
        wait();
      };
      wait();
      return () => {
        current = false;
        cancelAnimationFrame(frame);
        clearTimeout(timer);
      };
    },
    { defer: true },
  );

  const isExited = () => shown() === "exited";

  const style = (): JSX.CSSProperties => {
    const now = shown();
    if (now === "exited") return { display: "none" };
    const duration = durationOf(entersIn(now));
    if (duration === 0) return {};
    return transitionStyles(props.transition ?? "fade", now, {
      duration,
      timingFunction: props.timingFunction || tokens["--osechi-ease-smooth"],
    });
  };

  return { style, isExited, isMounted: () => props.keepMounted === true || !isExited() };
}

export function TransitionWithoutThemeDefaults(
  props: TransitionWithoutThemeDefaultsProps,
): JSX.Element {
  const { style, isMounted } = createTransition(props);
  return <Show when={isMounted()}>{untrack(() => props.children(style))}</Show>;
}

/** @public */
export function Transition(rawProps: TransitionProps): JSX.Element {
  return <TransitionWithoutThemeDefaults {...withDefaults(defaults, rawProps)} />;
}

Transition.extend = extend<TransitionProps>;
Transition.withProps = withProps(Transition);

export function TransitionSpan(props: {
  transitionStyle: JSX.CSSProperties | undefined;
  children: JSX.Element;
}): JSX.Element {
  return <span style={props.transitionStyle}>{props.children}</span>;
}
