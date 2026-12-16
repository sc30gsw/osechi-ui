import type { JSX } from "@solidjs/web";
import { createMediaQuery } from "@osechi/primitives";
import { createEffect, createSignal, Show, untrack } from "solid-js";
import { createEnv } from "#/src/env.ts";
import { defaultsOf, withDefaults } from "#/src/parts.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import {
  type TransitionName,
  type TransitionPhase,
  type TransitionStyles,
  transitionStyles,
} from "#/src/transitions.ts";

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
  /** Renders the child once each time it is shown; the child reads its style through the accessor, which follows the phase of the transition. Under `prefers-reduced-motion: reduce` the child is shown and hidden with no transition, after any delay. */
  children: (style: () => JSX.CSSProperties) => JSX.Element;
};

const defaults = defaultsOf<TransitionProps>()({ transition: "fade", duration: 250 });

const settled = (mounted: boolean): TransitionPhase => (mounted ? "entered" : "exited");

export function Transition(rawProps: TransitionProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const reducedMotion = createMediaQuery("(prefers-reduced-motion: reduce)");
  const env = createEnv();
  const durationOf = (mounted: boolean) => {
    if (reducedMotion() || env() === "test") return 0;
    return mounted ? props.duration : (props.exitDuration ?? props.duration);
  };
  const delayOf = (mounted: boolean) =>
    env() === "test" ? undefined : mounted ? props.enterDelay : props.exitDelay;
  const atOnce = (mounted: boolean) => durationOf(mounted) === 0 && delayOf(mounted) === undefined;
  const [phase, setPhase] = createSignal(settled(untrack(() => props.mounted)));
  const shown = () => (atOnce(props.mounted) ? settled(props.mounted) : phase());

  createEffect(
    () => props.mounted,
    (mounted) => {
      if (untrack(phase) === settled(mounted)) return;
      const { before, after, duration, delay } = untrack(() => ({
        before: mounted ? props.onEnter : props.onExit,
        after: mounted ? props.onEntered : props.onExited,
        duration: durationOf(mounted),
        delay: delayOf(mounted),
      }));
      let frame = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const settle = () => {
        after?.();
        setPhase(settled(mounted));
      };
      const start = () => {
        if (duration === 0) {
          before?.();
          settle();
          return;
        }
        frame = requestAnimationFrame(() => {
          setPhase(mounted ? "pre-entering" : "pre-exiting");
          frame = requestAnimationFrame(() => {
            before?.();
            setPhase(mounted ? "entering" : "exiting");
            timer = setTimeout(settle, duration);
          });
        });
      };
      if (delay === undefined) frame = requestAnimationFrame(start);
      else timer = setTimeout(start, delay);
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
      };
    },
    { defer: true },
  );

  const style = (): JSX.CSSProperties => {
    const now = shown();
    if (now === "exited") return { display: "none" };
    if (durationOf(props.mounted) === 0) return {};
    return transitionStyles(props.transition, now, {
      duration: durationOf(props.mounted),
      timingFunction: props.timingFunction ?? tokens["--osechi-ease-smooth"],
    });
  };

  return (
    <Show when={props.keepMounted === true || shown() !== "exited"}>
      {untrack(() => props.children(style))}
    </Show>
  );
}

export function TransitionSpan(props: {
  transitionStyle: JSX.CSSProperties | undefined;
  children: JSX.Element;
}): JSX.Element {
  return <span style={props.transitionStyle}>{props.children}</span>;
}
