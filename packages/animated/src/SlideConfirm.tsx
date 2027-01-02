import { Button, type ButtonProps, CheckIcon, Loader, type LoaderProps } from "@osechi/core";
import {
  callHandler,
  createParts,
  createSideDrag,
  defaultsOf,
  disabledMark,
  type ElementProps,
  extend,
  prepareAnnouncements,
  rendersSomething,
  stableClass,
  stableClassesLike,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { variantColors } from "@osechi/core/authoring/variant-colors.stylex";
import { writingDirection } from "@osechi/core/authoring/writing-direction.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import {
  children,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  Match,
  onCleanup,
  onFlush,
  Show,
  Switch,
  untrack,
} from "solid-js";
import { CrossIcon } from "#/src/internal-cross-icon.tsx";
import { createAction } from "#/src/internal-action.ts";
import { type ActionStatus, takesAPress } from "#/src/internal-action-states.ts";
import { createActionWords, type Message } from "#/src/internal-action-words.ts";
import { createArm, ignoreHeldEnter, isDisabled } from "#/src/internal-arm.ts";
import { buttonClassesWithoutLoader } from "#/src/internal-button-classes.ts";
import { slideProgress } from "#/src/internal-slide-progress.ts";
import { type Slide, slideAfter, type SlideEvent } from "#/src/internal-slide-states.ts";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";
const onRightToLeft = `:where(${writingDirection.rightToLeft})`;

const gap = "0.25rem";
const handleSize = `calc(var(--button-height) - 2 * ${gap})`;
const trackRadius = `var(--button-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`;
const handleRadius = `calc(${trackRadius} - ${gap})`;
const progress = "--slide-confirm-progress";

const rebound =
  "linear(0, 0.03, 0.11, 0.25, 0.44, 0.69, 1, 0.97, 0.95, 0.945, 0.95, 0.97, 1, 0.99, 0.985, 0.99, 1)";
const there = "calc(6 * var(--slide-confirm-onward))";
const back = "calc(-3 * var(--slide-confirm-onward))";
const shake = stylex.keyframes({
  "0%, 100%": { translate: "0" },
  "20%, 60%": { translate: there },
  "40%, 80%": { translate: back },
});
const shakeAgain = stylex.keyframes({
  from: { translate: "0" },
  "20%, 60%": { translate: there },
  "40%, 80%": { translate: back },
  to: { translate: "0" },
});

const styles = stylex.create({
  root: {
    "--button-color": {
      default: null,
      '[data-status="done"]': tokens["--osechi-color-green-contrast"],
    },
    "--slide-confirm-progress": {
      default: "0",
      '[data-status="pending"]': "1",
      '[data-status="done"]': "1",
    },
    "--slide-confirm-rim": {
      default: tokens["--osechi-color-text"],
      '[data-variant="filled"]': variantColors.color,
      '[data-variant="gradient"]': variantColors.color,
    },
    "--slide-confirm-rim-width": { default: "0rem", '[data-status="failed"]': "0.125rem" },
    "--slide-confirm-handle": {
      default: "var(--slide-confirm-rim)",
      '[data-status="done"]': tokens["--osechi-color-green-6"],
      '[data-status="failed"]': tokens["--osechi-color-red-6"],
    },
    "--slide-confirm-arrow": {
      default: tokens["--osechi-color-body"],
      '[data-variant="filled"]': variantColors.background,
      '[data-variant="gradient"]': variantColors.background,
    },
    "--slide-confirm-symbol": {
      default: "var(--slide-confirm-arrow)",
      '[data-status="done"]': tokens["--osechi-color-green-contrast"],
      '[data-status="failed"]': tokens["--osechi-color-red-contrast"],
    },
    isolation: "isolate",
    maxWidth: "100%",
    paddingInline: "calc(var(--button-height) + 0.25rem)",
    pointerEvents: {
      default: null,
      '[data-status="pending"]': "none",
      '[data-status="done"]': "none",
    },
    transform: "none",
    "::before": {
      backgroundColor: tokens["--osechi-color-green-6"],
      borderRadius: "inherit",
      clipPath: {
        default: `inset(${gap} ${gap} ${gap} calc(100% - ${handleSize} - ${gap}) round ${handleRadius})`,
        [onRightToLeft]: `inset(${gap} calc(100% - ${handleSize} - ${gap}) ${gap} ${gap} round ${handleRadius})`,
        '[data-status="done"]': `inset(calc(-1 * ${trackRadius}) round ${trackRadius})`,
      },
      content: '""',
      display: { default: null, [forcedColors]: "none" },
      inset: "calc(-1 * var(--button-border-width, 0.0625rem))",
      pointerEvents: "none",
      position: "absolute",
      transitionDuration: tokens["--osechi-duration-normal"],
      transitionProperty: {
        default: "none",
        '[data-status="done"]': { default: "clip-path", [reducedMotion]: "none" },
      },
      transitionTimingFunction: tokens["--osechi-ease-out"],
      visibility: { default: "hidden", '[data-status="done"]': "visible" },
      zIndex: -1,
    },
  },
  track: {
    display: "contents",
  },
  rail: {
    insetBlock: gap,
    insetInlineEnd: `calc(${handleSize} + ${gap})`,
    insetInlineStart: gap,
    pointerEvents: "none",
    position: "absolute",
    transform: {
      default: `translateX(calc(var(${progress}) * 100%))`,
      [onRightToLeft]: `translateX(calc(var(${progress}) * -100%))`,
    },
    transitionDuration: {
      default: "500ms",
      '[data-status="pending"]': tokens["--osechi-duration-normal"],
      '[data-status="done"]': tokens["--osechi-duration-normal"],
    },
    transitionProperty: {
      default: "transform",
      "[data-sliding]": "none",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: {
      default: rebound,
      '[data-status="pending"]': tokens["--osechi-ease-out"],
      '[data-status="done"]': tokens["--osechi-ease-out"],
    },
  },
  handle: {
    "--slide-confirm-onward": { default: "1px", [onRightToLeft]: "-1px" },
    alignItems: "center",
    animationDelay: "250ms",
    animationDuration: "400ms",
    animationName: {
      default: null,
      '[data-shakes="odd"]': { default: shake, [reducedMotion]: "none" },
      '[data-shakes="even"]': { default: shakeAgain, [reducedMotion]: "none" },
    },
    backgroundColor: { default: "var(--slide-confirm-handle)", [forcedColors]: "ButtonText" },
    borderRadius: handleRadius,
    boxShadow: {
      default: "inset 0 0 0 var(--slide-confirm-rim-width) var(--slide-confirm-rim)",
      [forcedColors]: "none",
    },
    color: { default: "var(--slide-confirm-symbol)", [forcedColors]: "ButtonFace" },
    cursor: { default: null, "[data-slides]": "grab", "[data-sliding]": "grabbing" },
    display: "flex",
    forcedColorAdjust: { default: null, [forcedColors]: "none" },
    height: "100%",
    justifyContent: "center",
    pointerEvents: { default: null, "[data-slides]": "auto" },
    touchAction: "pan-y",
    width: handleSize,
    "::after": {
      content: '""',
      height: "max(100%, 2.75rem)",
      insetBlockStart: "50%",
      insetInlineStart: `calc(-1 * ${gap})`,
      position: "absolute",
      transform: "translateY(-50%)",
      width: "2.75rem",
    },
  },
  messages: {
    alignItems: "center",
    display: "inline-grid",
    height: "100%",
    justifyItems: "center",
    minWidth: "11rem",
  },
  message: {
    alignItems: "center",
    display: "inline-flex",
    gap: tokens["--osechi-spacing-xs"],
    gridArea: "1 / 1",
    paddingInline: {
      default: null,
      "[data-leaves-room]": `calc((1em + ${tokens["--osechi-spacing-xs"]}) / 2)`,
    },
    opacity: {
      default: 0,
      "[data-shown]": 1,
      "[data-shown][data-fades]": `calc(1 - 1.25 * var(${progress}))`,
    },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "opacity, visibility",
      "[data-named]": {
        default: "opacity",
        "[data-sliding]": "none",
        [reducedMotion]: "none",
      },
      "[data-shown]": {
        default: "opacity",
        "[data-sliding]": "none",
        [reducedMotion]: "none",
      },
      "[data-sliding]": "none",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    visibility: { default: "hidden", "[data-named]": "visible", "[data-shown]": "visible" },
  },
  icon: {
    display: "inline-flex",
    flexShrink: 0,
  },
});

const { section: _section, ...classesOfTheButton } = buttonClassesWithoutLoader;

export type SlideConfirmProps = ElementProps<
  "button",
  typeof styles,
  {
    /** Runs when the handle is let go at the end, or on a second press 0.5 to 3 seconds after the first. The button is `pending` until its promise settles. */
    onConfirm: () => unknown;
    /** The words on the track, such as "Slide to pay". They name the button while no other text takes their place, so an element must hold text. */
    label: JSX.Element;
    /** Tells how to confirm without a slide, such as "Press again to pay". Its text describes the button to assistive technology, and it takes the place of `label` for 3 seconds after a press. An icon alone is not read out. Keep it short: the widest message sets the width of the button. */
    hint: JSX.Element;
    /** How far along the track counts as the end, from 0 to 1. */
    confirmThreshold?: number;
    /** What the handle shows while the button is `idle` or `failed`. An arrow when left out. */
    icon?: JSX.Element;
    /** Shown while the action runs, and read out. Without it only the loader in the handle shows. */
    pendingLabel?: JSX.Element;
    /** Shown once the action is done, and read out. Without it the green track and the tick stand alone. */
    doneLabel?: JSX.Element;
    /** Shown beside a cross once the action has failed, and read out. Without it the cross stands beside `label`. */
    failedLabel?: JSX.Element;
    /** Where the action is, for an app that holds it. The promise of `onConfirm` and `resetAfter` then change nothing. */
    status?: ActionStatus;
    /** How long `done` stays before the button can be used again, in milliseconds. `Infinity` keeps it for ever. Read when the action ends. */
    resetAfter?: number;
    /** Called with what `onConfirm` threw, or what its promise was refused with. Without it the page reports the error. */
    onError?: (error: unknown) => void;
    /** Not taken: a click alone does not confirm. Use `onConfirm`. */
    onClick?: never;
    /** Not taken: the words are `label`. */
    children?: never;
    autoContrast?: ButtonProps["autoContrast"];
    color?: ButtonProps["color"];
    disabled?: ButtonProps["disabled"];
    fullWidth?: ButtonProps["fullWidth"];
    radius?: ButtonProps["radius"];
    size?: ButtonProps["size"];
  },
  Exclude<keyof typeof classesOfTheButton, "root">
>;

const defaults = defaultsOf<SlideConfirmProps>("SlideConfirm")({
  confirmThreshold: 0.95,
  resetAfter: 2000,
  size: "md",
});

type Outcome = { readonly status: ActionStatus; readonly failures: number };

function outcomeAfter(before: Outcome | undefined, status: ActionStatus): Outcome {
  if (before === undefined) return { status, failures: 0 };
  if (before.status === status) return before;
  return { status, failures: before.failures + (status === "failed" ? 1 : 0) };
}

const loaderColor: LoaderProps["color"] = "currentColor";

function SlideArrow(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="1.125em" height="1.125em" fill="none" aria-hidden="true">
      <path
        d="M3 8h10M9 4l4 4-4 4"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export function SlideConfirm(rawProps: SlideConfirmProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("SlideConfirm", styles, props, {
    keep: [
      "onConfirm",
      "label",
      "hint",
      "confirmThreshold",
      "icon",
      "pendingLabel",
      "doneLabel",
      "failedLabel",
      "status",
      "resetAfter",
      "onError",
      "onClick",
      "children",
      "autoContrast",
      "color",
      "disabled",
      "fullWidth",
      "radius",
    ],
    mod: () => ({ status: action.status(), fills: true }),
    wraps: Object.keys(classesOfTheButton),
  });
  const action = createAction({
    run: () => props.onConfirm(),
    status: () => props.status,
    resetAfter: () => props.resetAfter,
    onError: () => props.onError,
  });
  const arm = createArm(action);

  const elements: { button?: HTMLElement; rail?: HTMLElement; handle?: HTMLElement } = {};
  const [pulled, setPulled] = createSignal<number | undefined>(undefined);
  const isSliding = () => {
    const at = pulled();
    return at !== undefined;
  };
  const slides = () => takesAPress(action.status()) && disabledMark(props) === undefined;

  const held: {
    slide: Slide;
    pulled: number | undefined;
    endsOutside: AbortController | undefined;
  } = { slide: "resting", pulled: undefined, endsOutside: undefined };
  const pullTo = (progress: number | undefined) => {
    held.pulled = progress;
    onFlush(() => setPulled(held.pulled));
  };
  const listenForAnEndOutside = () => {
    const page = elements.button?.ownerDocument;
    if (held.endsOutside !== undefined || page === undefined) return;
    held.endsOutside = new AbortController();
    const untilItEnds = { capture: true, signal: held.endsOutside.signal };
    page.addEventListener("pointerdown", () => take({ kind: "lost" }), untilItEnds);
    page.addEventListener(
      "keydown",
      ({ key }) => {
        if (key === "Escape") take({ kind: "lost" });
      },
      untilItEnds,
    );
  };
  onCleanup(() => held.endsOutside?.abort());
  const take = (event: SlideEvent) => {
    const step = slideAfter(held.slide, event);
    held.slide = step.slide;
    if (held.slide === "sliding") listenForAnEndOutside();
    else {
      held.endsOutside?.abort();
      held.endsOutside = undefined;
      pullTo(undefined);
    }
    if (step.asks === "confirm") arm.confirm();
    if (step.asks === "press" && elements.button !== undefined) arm.pressShortly(elements.button);
  };
  const canSlide = (button: HTMLElement) => action.canStart() && !isDisabled(button);
  const handle = createSideDrag(({ isFirst, isLast, isCanceled, right }) => {
    const { button, rail } = elements;
    const isGone = button === undefined || rail === undefined;
    if (isCanceled || isGone || !canSlide(button)) return take({ kind: "lost" });
    if (isFirst) {
      prepareAnnouncements(button.ownerDocument);
      take({ kind: "down" });
    }
    take({ kind: "move", distance: Math.abs(right) });
    const at = slideProgress(rail, right);
    if (held.slide === "sliding") pullTo(at);
    if (isLast) take({ kind: "up", isAtTheEnd: at >= props.confirmThreshold });
  });
  createEffect(slides, (isStillTaken) => {
    if (!isStillTaken) take({ kind: "lost" });
  });

  const { shown, given, hasWords, keep } = createActionWords({
    status: action.status,
    isArmed: arm.isArmed,
    hint: () => props.hint,
    pendingLabel: () => props.pendingLabel,
    doneLabel: () => props.doneLabel,
    failedLabel: () => props.failedLabel,
  });
  const icon = children(() => props.icon);
  const label = children(() => <span>{props.label}</span>);
  const isBesideTheCross = () => shown() === "failed" && !hasWords("failed");
  const keepsItsName = () => shown() !== "failed" && !hasWords(shown());
  const isNamed = (message: Message) => message === "label" && keepsItsName();

  const hintId = createUniqueId();
  const isDescribing = () => shown() !== "hint" && hasWords("hint");
  const description = () =>
    [props["aria-describedby"], isDescribing() ? hintId : undefined].filter(Boolean).join(" ") ||
    undefined;
  const outcome = createMemo<Outcome>((before) => outcomeAfter(before, action.status()));
  const shakes = () => {
    const { status, failures } = outcome();
    if (status !== "failed" || failures === 0) return undefined;
    return failures % 2 === 1 ? "odd" : "even";
  };
  const slidingMark = () => (isSliding() ? "" : undefined);

  const drawn = (message: Message, content: () => JSX.Element) => (
    <span
      {...part("message")}
      ref={(element) => keep(message, element)}
      id={message === "hint" ? hintId : undefined}
      data-message={message}
      data-shown={shown() === message ? "" : undefined}
      data-named={isNamed(message) ? "" : undefined}
      data-leaves-room={message === "label" && !hasWords("failed") ? "" : undefined}
      data-fades={message === "pending" || message === "done" ? undefined : ""}
      data-sliding={slidingMark()}
      hidden={props.unstyled === true && shown() !== message && !isNamed(message)}
    >
      {content()}
    </span>
  );

  return (
    <Button
      {...root}
      autoContrast={props.autoContrast}
      color={props.color}
      disabled={props.disabled}
      fullWidth={props.fullWidth}
      radius={props.radius}
      size={props.size}
      ref={untrack(() =>
        [
          props.ref ?? [],
          (element: HTMLElement) => {
            elements.button = element;
          },
        ].flat(),
      )}
      aria-busy={action.status() === "pending" ? "true" : props["aria-busy"]}
      aria-disabled={takesAPress(action.status()) ? props["aria-disabled"] : "true"}
      aria-describedby={description()}
      onKeyDown={(event: KeyboardEvent) => {
        callHandler(props.onKeyDown, event);
        ignoreHeldEnter(event);
      }}
      onPointerDown={(event: PointerEvent) => {
        callHandler(props.onPointerDown, event);
        const isOnTheHandle =
          event.target instanceof Node && elements.handle?.contains(event.target) === true;
        if (!isOnTheHandle) take({ kind: "downBesideTheHandle" });
      }}
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        take({ kind: "click", isFromAPointer: event.detail > 0 });
      }}
    >
      <span
        {...part("track", () => ({
          style: { [progress]: pulled()?.toString() },
        }))}
      >
        <span {...part("messages")}>
          {drawn("label", () => (
            <Show when={!isBesideTheCross()}>{label()}</Show>
          ))}
          {drawn("hint", given.hint)}
          {drawn("pending", given.pending)}
          {drawn("done", given.done)}
          {drawn("failed", () => (
            <>
              <span {...part("icon")} aria-hidden="true">
                <CrossIcon />
              </span>
              <Show when={isBesideTheCross()}>{label()}</Show>
              <Show when={hasWords("failed")}>{given.failed()}</Show>
            </>
          ))}
        </span>
        <span
          {...part("rail")}
          ref={(element) => {
            elements.rail = element;
          }}
          data-sliding={slidingMark()}
          data-status={action.status()}
          aria-hidden="true"
        >
          <span
            {...part("handle")}
            ref={(element) => {
              elements.handle = element;
              handle.ref(element);
            }}
            data-slides={slides() ? "" : undefined}
            data-sliding={slidingMark()}
            data-shakes={shakes()}
          >
            <Switch fallback={<SlideArrow />}>
              <Match when={action.status() === "pending"}>
                <Loader
                  aria-hidden="true"
                  color={loaderColor}
                  size="1.25em"
                  unstyled={props.unstyled}
                />
              </Match>
              <Match when={action.status() === "done"}>
                <CheckIcon width="0.875em" height="0.875em" />
              </Match>
              <Match when={rendersSomething(icon())}>{icon()}</Match>
            </Switch>
          </span>
        </span>
      </span>
    </Button>
  );
}

SlideConfirm.classes = {
  ...stableClassesLike("SlideConfirm", classesOfTheButton),
  track: stableClass("SlideConfirm", "track"),
  rail: stableClass("SlideConfirm", "rail"),
  handle: stableClass("SlideConfirm", "handle"),
  messages: stableClass("SlideConfirm", "messages"),
  message: stableClass("SlideConfirm", "message"),
  icon: stableClass("SlideConfirm", "icon"),
};
SlideConfirm.extend = extend<SlideConfirmProps>;
SlideConfirm.withProps = withProps(SlideConfirm);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    SlideConfirm: SlideConfirmProps;
  }
}
