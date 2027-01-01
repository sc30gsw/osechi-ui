import { createReducedMotion } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createEffect, createMemo, createSignal, For, Show, untrack } from "solid-js";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClassesLike } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import {
  createTourBase,
  defaultTourTransition,
  type TourPart,
  tourSharedDefaults,
  tourSharedPropNames,
  type TourSharedProps,
  type TourTransitionProps,
} from "#/src/tour-base.ts";
import { TourContext, useTour } from "#/src/tour-context.ts";
import { createMeasured, restingBoxOf } from "#/src/tour-measure.ts";
import { tourRootLook } from "#/src/tour-root-look.ts";
import { showsBeacons, type TourMode } from "#/src/tour-states.ts";
import { stepsIn, TourStep, type TourStepProps } from "#/src/tour-step.tsx";
import { createTargetElement, elementOf, isAllInView } from "#/src/tour-target.ts";
import { createTopLayer } from "#/src/tour-top-layer.ts";
import { tourVariables } from "#/src/Tour.variables.ts";
import { TourBeacon } from "#/src/TourBeacon.tsx";
import { TourBody } from "#/src/TourBody.tsx";
import { TourCloseButton } from "#/src/TourCloseButton.tsx";
import { TourNavigation } from "#/src/TourNavigation.tsx";
import { TourOverlay } from "#/src/TourOverlay.tsx";
import { TourRoot } from "#/src/TourRoot.tsx";
import { TourTitle } from "#/src/TourTitle.tsx";
import { TourTooltip } from "#/src/TourTooltip.tsx";

const own = stylex.create({
  root: {},
});

const styles = withSharedLook(tourRootLook, own);

export type TourProps = ElementProps<
  "div",
  typeof styles,
  TourSharedProps & {
    /** `guided`, unless given, shows the steps one after another. `beacon` shows a beacon at the target of each step, which opens that step when it is pressed. */
    mode?: TourMode;
    /** On unless `false`: a target that is not all in view is scrolled to the middle of the window when its step opens. */
    withScrollIntoView?: boolean;
    /** Brings the target of each step that opens into view in place of the tour, also when it is in view. */
    scrollToHandler?: (element: HTMLElement) => void;
    /** How the tooltip enters and leaves: it pops in 200 milliseconds unless given. The overlay fades for as long. */
    transitionProps?: TourTransitionProps;
    /** How long the tooltip moves from one step to the next in milliseconds, 300 unless given. It moves at once to a target that is scrolled into view. */
    stepTransitionDuration?: number;
    /** The width of the tooltip in pixels, 360 unless given. It is narrower only in a window that has no room for it. */
    maxWidth?: number;
    /** The steps, each a `Tour.Step`. */
    children?: JSX.Element;
  },
  TourPart
>;

const defaults = defaultsOf<TourProps>(tourVariables)({
  ...tourSharedDefaults,
  mode: "guided",
  withScrollIntoView: true,
  stepTransitionDuration: 300,
  maxWidth: 360,
});

type Display = { readonly index: number; readonly step: TourStepProps };

type StepBeaconProps = {
  readonly step: TourStepProps;
  readonly takesTheFocus: () => boolean;
  readonly onPress: () => void;
};

function StepBeacon(props: StepBeaconProps): JSX.Element {
  const tour = useTour("Tour.Beacon");
  const title = children(() => props.step.title);
  const [button, setButton] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  createEffect(button, (element) => {
    if (element !== undefined && untrack(props.takesTheFocus)) {
      element.focus({ preventScroll: true });
    }
  });
  const label = () => {
    const given = title();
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

export function Tour(rawProps: TourProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const reducedMotion = createReducedMotion();
  const steps = createMemo(() => stepsIn(props.children));
  const base = createTourBase(props, {
    mode: () => props.mode,
    stepsCount: () => steps().length,
    stepOpened: (index) => steps()[index]?.onStepOpen?.(),
    stepClosed: (index) => steps()[index]?.onStepClose?.(),
  });

  const [exits, setExits] = createSignal(0);
  const display = createMemo<{ readonly exits: number; readonly shown?: Display }>((before) => {
    const index = base.openStep();
    if (index !== undefined) return { exits: exits(), shown: { index, step: steps()[index] } };
    return before?.exits === exits() ? before : { exits: exits() };
  });
  const shownStep = () => display().shown?.step;
  const title = children(() => shownStep()?.title);
  const body = children(() => shownStep()?.children);

  const target = createTargetElement(() => shownStep()?.target);
  const setRoot = createTopLayer({
    isShown: () => props.active || display().shown !== undefined,
    target: () => (base.isOpen() ? target() : undefined),
    tooltip: base.tooltip,
  });

  const needsScroll = (element: HTMLElement | undefined) =>
    props.withScrollIntoView &&
    props.scrollToHandler === undefined &&
    element !== undefined &&
    !isAllInView(element);
  const move = createMemo<{ readonly to?: number; readonly slides?: number }>((before) => {
    const to = base.openStep();
    if (to === undefined || before?.to === undefined) return { to };
    return untrack(() =>
      reducedMotion() || needsScroll(elementOf(steps()[to]?.target))
        ? { to }
        : { to, slides: props.stepTransitionDuration },
    );
  });
  const [landed, setLanded] = createSignal<object | undefined>(undefined);
  createEffect(move, (moved) => {
    if (moved.slides === undefined) return;
    const done = setTimeout(() => setLanded(moved), moved.slides);
    return () => clearTimeout(done);
  });
  const slides = () => (move() === landed() ? undefined : move().slides);
  createEffect(
    createMemo(() => (base.isOpen() && props.withScrollIntoView ? target() : undefined)),
    (element) => {
      if (element === undefined) return;
      untrack(() => {
        if (props.scrollToHandler !== undefined) props.scrollToHandler(element);
        else if (!isAllInView(element)) {
          element.scrollIntoView({
            behavior: reducedMotion() ? "auto" : "smooth",
            block: "center",
          });
        }
      });
    },
  );

  const box = createMeasured(() => {
    const element = target();
    return element && restingBoxOf(element);
  });
  const targetRect = () => {
    const at = box();
    return at && { top: at.y, left: at.x, width: at.width, height: at.height };
  };

  let pressedBeacon: number | undefined;
  createEffect(
    () => props.active,
    (active) => {
      if (!active) pressedBeacon = undefined;
    },
  );
  const { root } = createParts(tourVariables, styles, props, {
    keep: [
      "children",
      "ref",
      "mode",
      "withScrollIntoView",
      "scrollToHandler",
      "transitionProps",
      "stepTransitionDuration",
      "maxWidth",
      ...tourSharedPropNames,
    ],
    color: { filled: { color: "--tour-color" }, orPrimary: true },
    variables: {
      "tour-z-index": "zIndex",
      "tour-overlay-color": "overlayColor",
      "tour-tooltip-radius": () => undefined,
      "tour-tooltip-shadow": "tooltipShadow",
      "tour-beacon-size": () => undefined,
      "tour-beacon-color": () => undefined,
    },
  });

  return (
    <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
      <div {...root} popover="manual" ref={[props.ref, setRoot]}>
        <TourContext
          value={{
            ...base,
            step: () => display().shown?.index ?? base.step(),
            withOverlay: () => shownStep()?.withOverlay ?? props.withOverlay,
            hole: () => ({
              padding: shownStep()?.spotlightPadding ?? props.spotlightPadding,
              radius: shownStep()?.spotlightRadius ?? props.spotlightRadius,
            }),
            stage: {
              position: () => shownStep()?.position,
              fade: () => ({ ...defaultTourTransition, ...props.transitionProps }).duration,
              slides,
            },
            carried: carrierOf("Tour", props, theme, { passesUnstyled: true }),
          }}
        >
          <TourOverlay targetRect={targetRect()} />
          <Show
            when={showsBeacons({ active: props.active, mode: props.mode, beacon: base.beacon() })}
          >
            <For each={steps()}>
              {(step, index) => (
                <StepBeacon
                  step={step}
                  takesTheFocus={() => {
                    if (pressedBeacon !== index()) return false;
                    pressedBeacon = undefined;
                    return true;
                  }}
                  onPress={() => {
                    pressedBeacon = index();
                    base.openBeacon(index());
                  }}
                />
              )}
            </For>
          </Show>
          <TourTooltip
            mounted={base.isOpen()}
            targetElement={target()}
            w={props.maxWidth}
            transitionProps={{
              transition: "pop",
              ...props.transitionProps,
              onExited: () => {
                props.transitionProps?.onExited?.();
                setExits((count) => count + 1);
              },
            }}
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
        </TourContext>
      </div>
    </OptionalPortal>
  );
}

Tour.Root = TourRoot;
Tour.Step = TourStep;
Tour.Overlay = TourOverlay;
Tour.Tooltip = TourTooltip;
Tour.Title = TourTitle;
Tour.Body = TourBody;
Tour.Navigation = TourNavigation;
Tour.CloseButton = TourCloseButton;
Tour.Beacon = TourBeacon;
Tour.classes = stableClassesLike("Tour", TourRoot.classes);
Tour.extend = extend<TourProps>;
Tour.withProps = withProps(Tour);
