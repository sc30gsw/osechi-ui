import type { JSX } from "@solidjs/web";
import {
  children,
  createEffect,
  createMemo,
  createSignal,
  For,
  mapArray,
  Show,
  untrack,
} from "solid-js";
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

type StepBeaconProps = {
  readonly step: TourStepProps;
  readonly title: JSX.Element;
  readonly takesTheFocus: () => boolean;
  readonly onPress: () => void;
};

function StepBeacon(props: StepBeaconProps): JSX.Element {
  const tour = useTour("Tour.Beacon");
  const [button, setButton] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  createEffect(button, (element) => {
    if (element !== undefined && untrack(props.takesTheFocus)) {
      element.focus({ preventScroll: true });
    }
  });
  const label = () => {
    const given = props.title;
    const { beacon } = tour.labels();
    return typeof given === "string" || typeof given === "number" ? `${beacon}: ${given}` : beacon;
  };
  return (
    <Show when={props.step.withBeacon !== false}>
      <TourBeacon
        target={props.step.target}
        aria-label={label()}
        ref={setButton}
        onClick={() => props.onPress()}
      />
    </Show>
  );
}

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
  const titled = createMemo(
    mapArray(
      () => props.steps,
      (step) => ({ step, title: children(() => step.title) }),
    ),
  );
  const title = children(() => {
    const listed = titled().find(({ step }) => step === props.shown);
    return listed === undefined ? props.shown?.title : listed.title();
  });
  const body = children(() => props.shown?.children);

  let pressedBeacon: number | undefined;
  createEffect(
    () => props.active,
    (active) => {
      if (!active) pressedBeacon = undefined;
    },
  );

  return (
    <>
      <Show when={showsBeacons({ active: props.active, mode: tour.mode(), beacon: tour.beacon() })}>
        <For each={titled()}>
          {({ step, title }, index) => (
            <StepBeacon
              step={step}
              title={title()}
              takesTheFocus={() => {
                if (pressedBeacon !== index()) return false;
                pressedBeacon = undefined;
                return true;
              }}
              onPress={() => {
                pressedBeacon = index();
                tour.openBeacon(index());
              }}
            />
          )}
        </For>
      </Show>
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
