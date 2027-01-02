import { Button, type ButtonProps } from "@osechi/core";
import {
  announce,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  prepareAnnouncements,
  rendersSomething,
  stableClass,
  stableClassesLike,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { shrinks } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { variantColors } from "@osechi/core/authoring/variant-colors.stylex";
import { writingDirection } from "@osechi/core/authoring/writing-direction.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import {
  children,
  createEffect,
  createSignal,
  createUniqueId,
  onCleanup,
  onFlush,
  Show,
  untrack,
} from "solid-js";
import { createAction } from "#/src/internal-action.ts";
import { type ActionStatus, takesAPress } from "#/src/internal-action-states.ts";
import { bindHoldWithinTheElement } from "#/src/internal-hold.ts";
import { type Arm, shortPressOn } from "#/src/internal-hold-confirm-states.ts";
import { type Outcome, OutcomeMark } from "#/src/internal-outcome-mark.tsx";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";
const onRightToLeft = `:where(${writingDirection.rightToLeft})`;

const isFilled = '[data-variant="filled"]';
const isGradient = '[data-variant="gradient"]';
const isReplaced = "[data-replaced]";
const isInPlaceOfAnother = "[data-in-place]";
const isBesideItsMark = ":not(:only-child)";
const isOnlyRead = '[data-message="pending"]';
const isFull = ':is([data-holding], [data-status="pending"], [data-status="done"])';

const isTintedAndFull = `:not(${isFilled}, ${isGradient})${isFull}`;

const shadeOppositeToTheText = "oklch(from currentColor calc((0.6 - l) * 1000) 0 0 / 0.6)";

const inTheTextsHue = (lightness: number) =>
  `oklch(from ${variantColors.color} ${lightness} min(c, 0.17) h)`;
const fillUnderTheText = `var(--osechic-in-dark, ${inTheTextsHue(0.65)}) var(--osechic-in-light, ${inTheTextsHue(0.5)})`;

const onlyOnDarkAndLight = "clamp(0, max(l - 0.8, 0.4 - l) * 1000000, 1)";
const towardTheMiddle = `oklch(from ${variantColors.background} calc(0.54 + clamp(0, (l - 0.6) * 1000, 1) * 0.11) min(c, 0.17) h / ${onlyOnDarkAndLight})`;

const appears = stylex.keyframes({ from: { opacity: 0 } });

const styles = stylex.create({
  root: {
    "--button-color": { default: null, [isTintedAndFull]: tokens["--osechi-color-text"] },
    "--button-hover-color": { default: null, [isTintedAndFull]: tokens["--osechi-color-text"] },
    isolation: "isolate",
    pointerEvents: { default: null, '[data-status="done"]': "none" },
    transform: { default: null, "[data-holding]": shrinks.to97 },
    "::before": {
      backgroundColor: {
        default: fillUnderTheText,
        [isFilled]: { default: shadeOppositeToTheText, [forcedColors]: "Highlight" },
        [isGradient]: { default: shadeOppositeToTheText, [forcedColors]: "Highlight" },
        [forcedColors]: "Highlight",
      },
      backgroundImage: {
        default: null,
        [isFilled]: {
          default: `linear-gradient(${towardTheMiddle}, ${towardTheMiddle})`,
          [forcedColors]: "none",
        },
      },
      borderRadius: "inherit",
      clipPath: {
        default: "inset(0 100% 0 0)",
        [onRightToLeft]: "inset(0 0 0 100%)",
        [isFull]: "inset(0)",
      },
      content: '""',
      forcedColorAdjust: { default: null, [forcedColors]: "none" },
      inset: { default: "-0.0625rem", [forcedColors]: "auto 0 0" },
      height: { default: null, [forcedColors]: "0.25rem" },
      pointerEvents: "none",
      position: "absolute",
      transitionDuration: {
        default: tokens["--osechi-duration-normal"],
        "[data-holding]": "var(--hold-delay)",
      },
      transitionProperty: {
        default: "clip-path",
        [reducedMotion]: { default: "none", "[data-holding]": "clip-path" },
      },
      transitionTimingFunction: {
        default: tokens["--osechi-ease-out"],
        "[data-holding]": "linear",
      },
      zIndex: -1,
    },
  },
  messages: {
    alignItems: "center",
    display: "inline-grid",
    height: "100%",
    justifyItems: "center",
  },
  message: {
    alignItems: "center",
    clipPath: { default: null, [isOnlyRead]: "inset(50%)" },
    display: "inline-flex",
    gap: tokens["--osechi-spacing-xs"],
    gridArea: "1 / 1",
    opacity: { default: 0, "[data-shown]": 1 },
    transform: { default: "translateY(0.25em)", "[data-shown]": "none" },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "opacity, transform, visibility",
      "[data-shown]": { default: "opacity, transform", [reducedMotion]: "none" },
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    visibility: { default: "hidden", "[data-named]": "visible", "[data-shown]": "visible" },
    width: { default: null, [isOnlyRead]: 1 },
    height: { default: null, [isOnlyRead]: 1 },
    overflow: { default: null, [isOnlyRead]: "hidden" },
  },
  icons: {
    display: "inline-flex",
    position: "relative",
  },
  icon: {
    alignItems: "center",
    animationDuration: tokens["--osechi-duration-normal"],
    animationName: {
      default: null,
      [isInPlaceOfAnother]: { default: appears, [reducedMotion]: "none" },
    },
    display: "inline-flex",
    flexShrink: 0,
    inset: { default: null, [isInPlaceOfAnother]: "0 -1em" },
    justifyContent: "center",
    opacity: { default: null, [isReplaced]: 0 },
    position: { default: null, [isInPlaceOfAnother]: "absolute" },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "opacity, visibility",
      [isBesideItsMark]: "none",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    visibility: { default: null, [isReplaced]: { default: "hidden", "[data-named]": "visible" } },
  },
});

export type HoldConfirmProps = ElementProps<
  "button",
  typeof styles,
  {
    /** Runs after a hold of `holdDuration`, or on a second press 0.5 to 3 seconds after a short one. The button is `pending` until its promise settles, for 300 ms at least. */
    onConfirm: () => unknown;
    /** How long the button must be held, in milliseconds. */
    holdDuration?: number;
    /** Tells how to confirm. Its text describes the button to assistive technology, and it takes the place of the label for 3 seconds after a short press. An icon alone is not read out. Keep it short: the widest message sets the width of the button. */
    hint: JSX.Element;
    /** Names the button while the action runs, and is read out. The loader takes the place of the label and the sections. */
    pendingLabel?: JSX.Element;
    /** Shown beside a tick once the action is done, and read out. Without it only the tick shows. */
    doneLabel?: JSX.Element;
    /** Shown beside a cross once the action has failed, and read out. Without it only the cross shows. */
    failedLabel?: JSX.Element;
    /** Where the action is, for an app that holds it. The promise of `onConfirm` and `resetAfter` then change nothing. */
    status?: ActionStatus;
    /** How long `done` stays before the button can be used again, in milliseconds. `Infinity` keeps it for ever. Read when `done` begins. */
    resetAfter?: number;
    /** Called with what `onConfirm` threw, or what its promise was refused with. Without it the page reports the error. */
    onError?: (error: unknown) => void;
    /** Not taken: a click alone does not confirm. Use `onConfirm`. */
    onClick?: never;
    autoContrast?: ButtonProps["autoContrast"];
    children?: ButtonProps["children"];
    color?: ButtonProps["color"];
    disabled?: ButtonProps["disabled"];
    fullWidth?: ButtonProps["fullWidth"];
    gradient?: ButtonProps["gradient"];
    justify?: ButtonProps["justify"];
    /** The tick or the cross takes its place. */
    leftSection?: ButtonProps["leftSection"];
    loaderProps?: ButtonProps["loaderProps"];
    radius?: ButtonProps["radius"];
    /** Hidden while the tick or the cross shows, which takes its place without a `leftSection`. */
    rightSection?: ButtonProps["rightSection"];
    size?: ButtonProps["size"];
    variant?: ButtonProps["variant"];
  },
  Exclude<keyof typeof Button.classes, "root">
>;

const defaults = defaultsOf<HoldConfirmProps>("HoldConfirm")({
  holdDuration: 1000,
  resetAfter: 2000,
});

const doublePressTime = 500;

const armedTime = 3000;

function armAt(armed: number | undefined, now: number): Arm {
  if (armed === undefined) return "off";
  return now - armed < doublePressTime ? "tooSoon" : "ready";
}

type Message = "label" | "hint" | Exclude<ActionStatus, "idle">;

export function HoldConfirm(rawProps: HoldConfirmProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("HoldConfirm", styles, props, {
    keep: [
      "onConfirm",
      "holdDuration",
      "hint",
      "pendingLabel",
      "doneLabel",
      "failedLabel",
      "status",
      "resetAfter",
      "onError",
      "onClick",
      "autoContrast",
      "children",
      "color",
      "disabled",
      "fullWidth",
      "gradient",
      "justify",
      "leftSection",
      "loaderProps",
      "radius",
      "rightSection",
    ],
    mod: () => ({ status: action.status(), fills: true }),
    wraps: Object.keys(Button.classes),
    winningStyle: () => ({ "--hold-delay": `${props.holdDuration}ms` }),
  });
  const action = createAction({
    run: () => props.onConfirm(),
    status: () => props.status,
    resetAfter: () => props.resetAfter,
    onError: () => props.onError,
  });

  const [armed, setArmed] = createSignal<number | undefined>(undefined);
  let armedSince: number | undefined;
  let disarming: ReturnType<typeof setTimeout> | undefined;
  const arm = (at: number | undefined) => {
    clearTimeout(disarming);
    armedSince = at;
    onFlush(() => setArmed(armedSince));
    if (at !== undefined) disarming = setTimeout(() => arm(undefined), armedTime);
  };
  onCleanup(() => clearTimeout(disarming));
  const confirm = () => {
    arm(undefined);
    action.start();
  };
  const isDisabled = (element: Element) => element.matches(":disabled, [data-disabled]");
  const pressShortly = (event: MouseEvent & { readonly currentTarget: Element }) => {
    event.preventDefault();
    if (isDisabled(event.currentTarget)) return;
    const now = performance.now();
    const press = shortPressOn(armAt(armedSince, now), action.canStart());
    if (press === "confirms") confirm();
    else if (press === "arms") arm(now);
  };

  const [button, setButton] = createSignal<HTMLElement | undefined>(undefined);
  createEffect(
    () => ({ element: button(), delay: props.holdDuration }),
    ({ element, delay }) => {
      if (element === undefined) return undefined;
      const ignoreHeldEnter = (event: KeyboardEvent) => {
        if (event.repeat && event.key === "Enter") event.preventDefault();
      };
      element.addEventListener("keydown", ignoreHeldEnter);
      const release = bindHoldWithinTheElement(element, {
        delay,
        disabled: () => isDisabled(element) || !action.canStart(),
        onPress: () => prepareAnnouncements(element.ownerDocument),
        onHold: confirm,
      });
      return () => {
        release();
        element.removeEventListener("keydown", ignoreHeldEnter);
      };
    },
  );

  const given = {
    label: children(() => props.children),
    hint: children(() => props.hint),
    pending: children(() => props.pendingLabel),
    done: children(() => props.doneLabel),
    failed: children(() => props.failedLabel),
  };
  const hasWords = (message: Message) => message === "label" || rendersSomething(given[message]());
  const shown = (): Message => {
    const status = action.status();
    const pressedAt = armed();
    const isHinting = pressedAt !== undefined && hasWords("hint");
    if (isHinting && (status === "idle" || status === "failed")) return "hint";
    return status === "idle" ? "label" : status;
  };
  const isNamed = (message: Message) => message === "label" && !hasWords(shown());

  const messages: Partial<Record<Message, HTMLElement>> = {};
  let beforeTheHint: Message | undefined;
  createEffect(shown, (message, before) => {
    const isBack = message === beforeTheHint;
    if (message !== "hint") beforeTheHint = message;
    if (before === undefined || message === "label" || isBack) return;
    const element = messages[message];
    if (element === undefined) return;
    announce(element.textContent ?? "", { doc: element.ownerDocument });
  });

  const hintId = createUniqueId();
  const isDescribing = () => shown() !== "hint" && hasWords("hint");
  const description = () =>
    [props["aria-describedby"], isDescribing() ? hintId : undefined].filter(Boolean).join(" ") ||
    undefined;

  const drawn = (message: Message, mark?: () => JSX.Element) => (
    <span
      {...part("message")}
      ref={(element) => {
        messages[message] = element;
      }}
      id={message === "hint" ? hintId : undefined}
      data-message={message}
      data-shown={shown() === message ? "" : undefined}
      data-named={isNamed(message) ? "" : undefined}
      hidden={props.unstyled === true && shown() !== message && !isNamed(message)}
    >
      {mark?.()}
      <Show when={given[message].toArray().length > 1} fallback={given[message]()}>
        <span>{given[message]()}</span>
      </Show>
    </span>
  );
  const left = children(() => props.leftSection);
  const right = children(() => props.rightSection);
  const placeOfTheMark = () => {
    if (rendersSomething(left())) return "left";
    return rendersSomething(right()) ? "right" : "message";
  };
  const markOf = (reached: () => Outcome, isInPlace: boolean) => (
    <span {...part("icon")} aria-hidden="true" data-in-place={isInPlace ? "" : undefined}>
      <OutcomeMark outcome={reached()} />
    </span>
  );
  const showsIconsOfTheApp = () => shown() === "label" || shown() === "hint";
  const shownOutcome = (): Outcome | undefined => {
    const message = shown();
    return message === "done" || message === "failed" ? message : undefined;
  };
  const section = (place: "left" | "right", iconOfTheApp: () => JSX.Element) => (
    <Show when={rendersSomething(iconOfTheApp())}>
      <span {...part("icons")}>
        <span
          {...part("icon")}
          data-replaced={showsIconsOfTheApp() ? undefined : ""}
          data-named={hasWords(shown()) ? undefined : ""}
          hidden={props.unstyled === true && !showsIconsOfTheApp() && hasWords(shown())}
        >
          {iconOfTheApp()}
        </span>
        <Show when={placeOfTheMark() === place}>
          <Show when={shownOutcome()}>{(reached) => markOf(reached, true)}</Show>
        </Show>
      </span>
    </Show>
  );
  const outcome = (reached: Outcome) =>
    drawn(reached, () => (
      <Show when={placeOfTheMark() === "message"}>{markOf(() => reached, false)}</Show>
    ));

  return (
    <Button
      {...root}
      autoContrast={props.autoContrast}
      color={props.color}
      disabled={props.disabled}
      fullWidth={props.fullWidth}
      gradient={props.gradient}
      justify={props.justify}
      leftSection={section("left", left)}
      loaderProps={props.loaderProps}
      loading={action.status() === "pending"}
      radius={props.radius}
      rightSection={section("right", right)}
      size={props.size}
      variant={props.variant}
      ref={untrack(() => [props.ref ?? [], setButton].flat())}
      aria-disabled={takesAPress(action.status()) ? props["aria-disabled"] : "true"}
      aria-describedby={description()}
      onClick={pressShortly}
    >
      <span {...part("messages")}>
        {drawn("label")}
        {drawn("hint")}
        {drawn("pending")}
        {outcome("done")}
        {outcome("failed")}
      </span>
    </Button>
  );
}

HoldConfirm.classes = {
  ...stableClassesLike("HoldConfirm", Button.classes),
  messages: stableClass("HoldConfirm", "messages"),
  message: stableClass("HoldConfirm", "message"),
  icons: stableClass("HoldConfirm", "icons"),
  icon: stableClass("HoldConfirm", "icon"),
};
HoldConfirm.extend = extend<HoldConfirmProps>;
HoldConfirm.withProps = withProps(HoldConfirm);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    HoldConfirm: HoldConfirmProps;
  }
}
