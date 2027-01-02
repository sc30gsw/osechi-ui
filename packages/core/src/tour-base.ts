import { createFocusReturn, createHotkeys } from "@osechi/primitives";
import { isServer } from "@solidjs/web";
import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  onCleanup,
  untrack,
} from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import { callEach } from "#/src/call-each.ts";
import type { OsechiColor } from "#/src/colors.ts";
import type { WithDefaults } from "#/src/defaults.ts";
import { createDirection } from "#/src/direction.tsx";
import { everyKeyOf } from "#/src/every-key.ts";
import { answerEscape, isEscapeAnswered } from "#/src/modal-escape.ts";
import type { PortalProps } from "#/src/portal.tsx";
import { createHeldValue, landUserPress } from "#/src/shown-value.ts";
import type { ScaleKey, VariableProp } from "#/src/style-props.ts";
import { createHeld } from "#/src/tour-held.ts";
import { defaultTourLabels, type TourLabels } from "#/src/tour-labels.ts";
import { openStepOf, reportOf, stepAfter, stepBefore, type TourMode } from "#/src/tour-states.ts";
import type { tourRootVariables } from "#/src/TourRoot.variables.ts";
import type { TransitionProps } from "#/src/transition.tsx";

export type TourPart =
  | "overlay"
  | "spotlight"
  | "tooltip"
  | "title"
  | "body"
  | "navigation"
  | "navigationButton"
  | "stepCounter"
  | "closeButton"
  | "beacon"
  | "beaconPulse";

/** @public */
export type TourTransitionProps = Partial<
  Pick<
    TransitionProps,
    | "transition"
    | "duration"
    | "exitDuration"
    | "timingFunction"
    | "enterDelay"
    | "exitDelay"
    | "onEnter"
    | "onEntered"
    | "onExit"
    | "onExited"
  >
>;

export type TourSharedProps = {
  /** Whether the tour is on. The app's `active` stays the source of truth: `onClose` asks for `false`. */
  active?: boolean;
  /** Called when the user ends the tour: by Skip, by Close on the last step, by the close button, by Escape, by the arrow key past the last step, by a press on the overlay with `closeOnOverlayClick` or by `close` of `createTour`. A change the app makes to `active` does not call it. */
  onClose?: () => void;
  /** The index of the step the tour is on, from 0. Giving it makes the step controlled. In `mode="beacon"` no step opens until a beacon is pressed. */
  step?: number;
  /** The step an uncontrolled tour starts at, 0 unless given. It goes back there when it ends. */
  defaultStep?: number;
  /** Called with the step that a button, a key, a beacon or `createTour` asks for, unless it is the one the tour is on or is already moving to, and with `defaultStep` when an uncontrolled tour that ended goes back there. */
  onStepChange?: (step: number) => void;
  /** Called with each step that opens. */
  onStepOpen?: (step: number) => void;
  /** Called with each step that closes, before the next one opens and before `onClose`. */
  onStepClose?: (step: number) => void;
  /** On unless `false`: a dim layer covers the page around the target and takes the presses on it. */
  withOverlay?: boolean;
  /** Lets presses through to the target. The overlay still takes the presses around it. Focus is then free to leave the tooltip. */
  withOverlayInteraction?: boolean;
  /** On unless `false`: the tooltip has a close button. */
  withCloseButton?: boolean;
  /** On unless `false`: the right arrow key goes to the next step and the left one to the step before, the other way around in a right-to-left `DirectionProvider`. A key pressed in the target, in a field or in editable text does not, nor any key in `mode="beacon"`. */
  withKeyboardNavigation?: boolean;
  /** The pixels between the target and the edge of the hole in the overlay, 8 unless given. */
  spotlightPadding?: number;
  /** The corners of the hole in the overlay in pixels, 4 unless given. */
  spotlightRadius?: number;
  /** On unless `false`: Escape ends the tour while a step shows. An Escape that a part in the page answers, or one pressed inside an element with `data-osechi-stop-propagation="true"`, does not. */
  closeOnEscape?: boolean;
  /** A press on the overlay ends the tour. */
  closeOnOverlayClick?: boolean;
  /** The texts of the tour. Each one left out stays in English. */
  labels?: Partial<TourLabels>;
  /** On unless `false`: the tour renders in a `Portal`, out of the element it is written in. The server writes nothing of a tour in a portal. */
  withinPortal?: boolean;
  /** The props of that `Portal`. */
  portalProps?: Omit<PortalProps, "children">;
  /** `--tour-z-index` on the root, 10000 unless given. The tour is in the top layer, over the page whatever its `z-index`. */
  zIndex?: VariableProp<typeof tourRootVariables, "tour-z-index", number | string>;
  /** The colour of the overlay: any CSS colour, `--osechi-color-backdrop` unless given. */
  overlayColor?: string;
  /** The colour of the beacons and of the button that goes on: a palette, a palette's shade or any CSS colour, the primary palette unless given. */
  color?: OsechiColor;
  /** The shadow of the tooltip, `--tour-tooltip-shadow`: a key of the `shadow` scale or any CSS box-shadow, `md` unless given. */
  tooltipShadow?: VariableProp<
    typeof tourRootVariables,
    "tour-tooltip-shadow",
    ScaleKey<"shadow"> | (string & {})
  >;
};

export const tourSharedPropNames = everyKeyOf<TourSharedProps>()([
  "active",
  "onClose",
  "step",
  "defaultStep",
  "onStepChange",
  "onStepOpen",
  "onStepClose",
  "withOverlay",
  "withOverlayInteraction",
  "withCloseButton",
  "withKeyboardNavigation",
  "spotlightPadding",
  "spotlightRadius",
  "closeOnEscape",
  "closeOnOverlayClick",
  "labels",
  "withinPortal",
  "portalProps",
  "zIndex",
  "overlayColor",
  "color",
  "tooltipShadow",
]);

export const tourSharedDefaults = {
  active: false,
  defaultStep: 0,
  withOverlay: true,
  withOverlayInteraction: false,
  withCloseButton: true,
  withKeyboardNavigation: true,
  spotlightPadding: 8,
  spotlightRadius: 4,
  closeOnEscape: true,
  closeOnOverlayClick: false,
  withinPortal: true,
} as const;

export const defaultTourTransition = { transition: "fade", duration: 200 } as const;

type TourBaseInput = Readonly<
  WithDefaults<TourSharedProps, typeof tourSharedDefaults> & {
    transitionProps?: TourTransitionProps;
  }
>;

type Tour = {
  readonly mode: Accessor<TourMode>;
  readonly stepsCount: Accessor<number>;
  readonly stepOpened?: (step: number) => void;
  readonly stepClosed?: (step: number) => void;
};

type OpenTooltip = { readonly element: HTMLElement; readonly target: HTMLElement | undefined };

type Named = {
  readonly current: Accessor<string | undefined>;
  readonly add: (given: Accessor<unknown>) => Accessor<string>;
};

function createNamed(): Named {
  const names = createHeld<Accessor<string>>();
  return {
    current: () => names.last()?.(),
    add: (given) => {
      const fallback = createUniqueId();
      const id = () => {
        const own = given();
        return typeof own === "string" ? own : fallback;
      };
      if (!isServer) onCleanup(names.add(id));
      return id;
    },
  };
}

const keepsEscape = '[data-osechi-stop-propagation="true"]';

const isEndingEscape = (event: KeyboardEvent) =>
  event.key === "Escape" &&
  !event.isComposing &&
  !isEscapeAnswered(event) &&
  !(event.target instanceof Element && event.target.closest(keepsEscape) !== null);

export function createTourBase(props: TourBaseInput, tour: Tour) {
  const direction = createDirection().dir;
  let isAsking = false;
  let reportsAfterTheAnswer = false;
  const [heldStep, setHeldStep, isControlled] = createHeldValue({
    value: () => props.step,
    defaultValue: () => props.defaultStep,
    finalValue: 0,
    onChange: (next) => {
      if (isAsking && !untrack(isControlled)) landUserPress();
      props.onStepChange?.(next);
    },
  });
  const askedStep = createAskedValue(heldStep, setHeldStep);
  const [beacon, setBeacon] = createSignal<number | undefined>((pressed) =>
    props.active ? pressed : undefined,
  );
  const tooltips = createHeld<OpenTooltip>();
  const beaconTargets = createHeld<HTMLElement>();

  const step = () => (tour.mode() === "beacon" ? beacon() : undefined) ?? heldStep();
  const openStep = createMemo(() =>
    openStepOf({
      active: props.active,
      mode: tour.mode(),
      step: heldStep(),
      beacon: beacon(),
      count: tour.stepsCount(),
    }),
  );

  const isOpen = () => {
    const open = openStep();
    return open !== undefined;
  };

  createEffect(
    createMemo(() => props.active),
    (active) => {
      untrack(() => {
        if (active || isControlled() || heldStep() === props.defaultStep) return;
        setHeldStep(props.defaultStep);
      });
    },
    { defer: true },
  );

  let reported: number | undefined;
  const report = (open: number | undefined) => {
    const { closed, opened } = reportOf(reported, open);
    reported = open;
    untrack(() =>
      callEach([
        closed === undefined ? undefined : () => props.onStepClose?.(closed),
        closed === undefined ? undefined : () => tour.stepClosed?.(closed),
        opened === undefined ? undefined : () => props.onStepOpen?.(opened),
        opened === undefined ? undefined : () => tour.stepOpened?.(opened),
      ]),
    );
  };
  createEffect(openStep, (open) => {
    if (isAsking) reportsAfterTheAnswer = true;
    else report(open);
  });

  const ask = (next: number) => {
    if (next === askedStep.now()) return;
    isAsking = true;
    try {
      askedStep.ask(next);
    } finally {
      isAsking = false;
      if (reportsAfterTheAnswer) {
        reportsAfterTheAnswer = false;
        report(untrack(openStep));
      }
    }
  };

  const close = () => {
    setBeacon(undefined);
    callEach([() => report(undefined), () => props.onClose?.()]);
  };
  const setStep = (next: number) => {
    const pressed = beacon();
    if (tour.mode() === "beacon" && pressed !== undefined) setBeacon(next);
    ask(next);
  };

  const move =
    (to: (step: number, count: number) => number | "close") => (event: KeyboardEvent) => {
      const pressed = event.target;
      if (pressed instanceof Node && tooltips.all().some(({ target }) => target?.contains(pressed)))
        return;
      event.preventDefault();
      const next = to(heldStep(), tour.stepsCount());
      if (next === "close") close();
      else ask(next);
    };
  const [goOn, goBack] = [move(stepAfter), move(stepBefore)];
  createHotkeys(() => {
    if (!props.active || !props.withKeyboardNavigation || tour.mode() !== "guided") return [];
    const [onward, backward] =
      direction() === "rtl" ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
    return [
      [onward, goOn, { preventDefault: false }],
      [backward, goBack, { preventDefault: false }],
    ];
  });

  createEffect(
    () => ({ hears: isOpen() && props.closeOnEscape, open: tooltips.all() }),
    ({ hears, open }) => {
      if (!hears) return;
      const heard = new AbortController();
      const end = (event: KeyboardEvent) => {
        if (!isEndingEscape(event)) return;
        answerEscape(event);
        close();
      };
      for (const { element } of open) element.addEventListener("keydown", end, heard);
      window.addEventListener("keydown", end, heard);
      return () => heard.abort();
    },
  );

  createFocusReturn({ opened: () => props.active, surface: () => tooltips.last()?.element });

  return {
    mode: tour.mode,
    step,
    openStep,
    isOpen,
    setStep,
    stepsCount: tour.stepsCount,
    close,
    beacon,
    openBeacon: (index: number) => {
      setBeacon(index);
      ask(index);
    },
    addTooltip: tooltips.add,
    tooltips: tooltips.all,
    addBeaconTarget: beaconTargets.add,
    beaconTargets: beaconTargets.all,
    title: createNamed(),
    body: createNamed(),
    labels: createMemo<TourLabels>(() => ({ ...defaultTourLabels, ...props.labels })),
    withOverlay: () => props.withOverlay,
    withInteraction: () => props.withOverlayInteraction,
    withCloseButton: () => props.withCloseButton,
    closeOnOverlayClick: () => props.closeOnOverlayClick,
    hole: () => ({ padding: props.spotlightPadding, radius: props.spotlightRadius }),
    color: () => props.color,
    transition: () => props.transitionProps,
  };
}

export type TourBase = ReturnType<typeof createTourBase>;
