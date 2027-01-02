import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Show } from "solid-js";
import { type ButtonLoadingPhase, isLoaderMounted, nextLoadingPhase } from "#/src/button-states.ts";
import { Loader, type LoaderProps } from "#/src/Loader.tsx";
import { compiledClass } from "#/src/part-sources.ts";
import { TransitionSpan, TransitionWithoutThemeDefaults } from "#/src/transition.tsx";

const styles = stylex.create({
  moving: {
    display: "inline-flex",
  },
});

type ButtonLoadingGiven = {
  readonly loading: boolean;
  readonly color: LoaderProps["color"];
  readonly size: LoaderProps["size"];
  readonly unstyled: boolean;
  readonly loaderProps: LoaderProps | undefined;
  readonly children: (loader: () => JSX.Element) => JSX.Element;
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
      transition="fade"
      duration={150}
      onEntered={() => setPhase((current) => nextLoadingPhase(current, true, true))}
      onExited={() => setPhase((current) => nextLoadingPhase(current, false, true))}
    >
      {(transitionStyle) => (
        <Show when={isMounted()}>
          {props.children(() => (
            <TransitionSpan
              class={props.unstyled ? undefined : compiledClass(styles.moving)}
              transitionStyle={isMoving() ? transitionStyle() : undefined}
            >
              <Loader
                aria-hidden="true"
                color={props.color}
                size={props.size}
                unstyled={props.unstyled}
                {...props.loaderProps}
              />
            </TransitionSpan>
          ))}
        </Show>
      )}
    </TransitionWithoutThemeDefaults>
  );
}
