import type { JSX } from "@solidjs/web";
import { children, createEffect, createMemo, For, mapArray, Show } from "solid-js";
import { rendersSomething } from "#/src/renders-something.ts";
import type { TourTransitionProps } from "#/src/tour-base.ts";
import { useTour } from "#/src/tour-context.ts";
import { showsBeacons } from "#/src/tour-states.ts";
import type { TourStepProps } from "#/src/tour-step.tsx";
import { TourBeacon } from "#/src/TourBeacon.tsx";
import { TourBody } from "#/src/TourBody.tsx";
import { TourCloseButton } from "#/src/TourCloseButton.tsx";
import { TourNavigation } from "#/src/TourNavigation.tsx";
import { TourTitle } from "#/src/TourTitle.tsx";
import { TourTooltip } from "#/src/TourTooltip.tsx";

const madeOf = (step: TourStepProps) => ({
  step,
  title: createMemo(children(() => step.title)),
  body: children(() => step.children),
});

type TourStepsProps = {
  readonly active: boolean;
  readonly steps: readonly TourStepProps[];
  readonly shown: TourStepProps | undefined;
  readonly target: HTMLElement | undefined;
  readonly maxWidth: number;
  readonly transitionProps: TourTransitionProps;
};

export function TourSteps(props: TourStepsProps): JSX.Element {
  const tour = useTour("Tour.Step");
  const waits = () =>
    showsBeacons({ active: props.active, mode: tour.mode(), beacon: tour.beacon() });
  const hasBeacon = (step: TourStepProps) => waits() && step.withBeacon !== false;
  const made = createMemo(
    mapArray(() => props.steps.filter((step) => step === props.shown || hasBeacon(step)), madeOf),
  );
  const shown = createMemo<ReturnType<typeof madeOf> | undefined>(
    (before) => made().find(({ step }) => step === props.shown) ?? (props.shown && before),
  );
  const title = () => shown()?.title();
  const body = () => shown()?.body();
  const beaconLabel = (given: unknown) => {
    const { beacon } = tour.labels();
    return typeof given === "string" || typeof given === "number" ? `${beacon}: ${given}` : beacon;
  };

  const beacons = new WeakMap<TourStepProps, HTMLElement>();
  let pressed: TourStepProps | undefined;
  createEffect(
    () => (props.active ? waits() : undefined),
    (isWaiting) => {
      if (isWaiting === false) return;
      if (pressed !== undefined) beacons.get(pressed)?.focus({ preventScroll: true });
      pressed = undefined;
    },
  );

  return (
    <>
      <For each={made().filter(({ step }) => hasBeacon(step))}>
        {({ step, title }) => (
          <TourBeacon
            target={step.target}
            aria-label={beaconLabel(title())}
            ref={(element) => void beacons.set(step, element)}
            onClick={() => {
              pressed = step;
              tour.openBeacon(props.steps.indexOf(step));
            }}
          />
        )}
      </For>
      <TourTooltip
        mounted={tour.isOpen()}
        targetElement={props.target}
        w={props.maxWidth}
        transitionProps={props.transitionProps}
      >
        <TourCloseButton />
        <Show when={rendersSomething(title())}>
          <TourTitle>{title()}</TourTitle>
        </Show>
        <Show when={rendersSomething(body())}>
          <TourBody>{body()}</TourBody>
        </Show>
        <TourNavigation />
      </TourTooltip>
    </>
  );
}
