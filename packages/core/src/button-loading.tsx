import type { JSX } from "@solidjs/web";
import { type Accessor, createMemo, createSignal, Show } from "solid-js";
import { type ButtonLoadingPhase, isLoaderMounted, nextLoadingPhase } from "#/src/button-states.ts";
import { TransitionWithoutThemeDefaults } from "#/src/transition.tsx";

type ButtonLoadingGiven = {
  readonly loading: boolean;
  readonly children: (motion: Accessor<JSX.CSSProperties | undefined>) => JSX.Element;
};

export function ButtonLoading(props: ButtonLoadingGiven): JSX.Element {
  const [phase, setPhase] = createSignal<ButtonLoadingPhase>((prev) =>
    prev === undefined
      ? props.loading
        ? "loading"
        : "idle"
      : nextLoadingPhase(prev, props.loading, false),
  );
  const isMoving = () => phase() === "entering" || phase() === "leaving";
  const isMounted = createMemo(() => isLoaderMounted(phase()));
  return (
    <TransitionWithoutThemeDefaults
      mounted={props.loading}
      transition="slide-down"
      duration={150}
      onEntered={() => setPhase((current) => nextLoadingPhase(current, true, true))}
      onExited={() => setPhase((current) => nextLoadingPhase(current, false, true))}
    >
      {(transitionStyle) => (
        <Show when={isMounted()}>
          {props.children(() => (isMoving() ? transitionStyle() : undefined))}
        </Show>
      )}
    </TransitionWithoutThemeDefaults>
  );
}
