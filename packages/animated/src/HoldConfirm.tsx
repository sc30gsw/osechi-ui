import {
  Button,
  type ButtonProps,
  CheckIcon,
  CloseIcon,
  Loader,
  type LoaderProps,
} from "@osechi/core";
import {
  announce,
  bindHold,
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
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { variantColors } from "@osechi/core/authoring/variant-colors.stylex";
import { writingDirection } from "@osechi/core/authoring/writing-direction.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { children, createEffect, createSignal, createUniqueId, onCleanup, untrack } from "solid-js";
import { createAction } from "#/src/internal-action.ts";
import type { ActionStatus } from "#/src/internal-action-states.ts";
import { type Arm, shortPressOn } from "#/src/internal-hold-confirm-states.ts";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";
const onRightToLeft = `:where(${writingDirection.rightToLeft})`;

const isFilled = ':is([data-variant="filled"], [data-variant="gradient"])';
const isFull = ':is([data-holding], [data-status="pending"], [data-status="done"])';

const isTintedAndFull = `:not(${isFilled})${isFull}`;

const styles = stylex.create({
  root: {
    color: {
      default: null,
      [isTintedAndFull]: `color-mix(in srgb, ${variantColors.color} 70%, ${tokens["--osechi-color-text"]})`,
    },
    isolation: "isolate",
    pointerEvents: {
      default: null,
      '[data-status="pending"]': "none",
      '[data-status="done"]': "none",
    },
    transform: { default: null, "[data-holding]": "scale(0.97)" },
    "::before": {
      backgroundColor: {
        default: "color-mix(in srgb, currentColor 12%, transparent)",
        [isFilled]: "oklch(from currentColor calc((0.6 - l) * 1000) 0 0 / 0.25)",
        [forcedColors]: "Highlight",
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
    display: "inline-flex",
    gap: tokens["--osechi-spacing-xs"],
    gridArea: "1 / 1",
    opacity: { default: 0, "[data-shown]": 1 },
    transform: { default: "translateY(0.25em)", "[data-shown]": "none" },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "opacity, transform, visibility",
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

export type HoldConfirmProps = ElementProps<
  "button",
  typeof styles,
  {
    /** Runs once each time the button is held for `holdDuration`, or is pressed a second time after a short press. When it returns a promise, the button is `pending` until that settles. */
    onConfirm: () => unknown;
    /** How long the button must be held, in milliseconds. */
    holdDuration?: number;
    /** Says that the button must be held, or pressed twice. It describes the button to assistive technology, and takes the place of the label for 3 seconds after a short press. The button is as wide as the longest of its texts, so keep it short. */
    hint: string;
    /** Shown while the action runs, and read out. Without it a loader takes the place of the label, and nothing is read out. */
    pendingLabel?: JSX.Element;
    /** Shown once the action is done, and read out. Without it a tick takes the place of the label, and nothing is read out. */
    doneLabel?: JSX.Element;
    /** Shown once the action has failed, until the next try, and read out. Without it a cross takes the place of the label, and nothing is read out. */
    failedLabel?: JSX.Element;
    /** Where the action is, for an app that holds it. The button then shows what it is given, and the promise of `onConfirm` moves nothing. */
    status?: ActionStatus;
    /** How long `done` stays before the button can be used again, in milliseconds. `false` keeps it for ever. */
    resetAfter?: number | false;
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
    leftSection?: ButtonProps["leftSection"];
    loaderProps?: ButtonProps["loaderProps"];
    radius?: ButtonProps["radius"];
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

const loaderColor: LoaderProps["color"] = "currentColor";

const doublePressTime = 500;

const armedTime = 3000;

function armAt(armed: number | undefined, now: number): Arm {
  if (armed === undefined) return "off";
  return now - armed < doublePressTime ? "fresh" : "ready";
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
    mod: () => ({ status: action.status() }),
    wraps: Object.keys(Button.classes),
  });
  const action = createAction({
    run: () => props.onConfirm(),
    status: () => props.status,
    resetAfter: () => props.resetAfter,
    onError: () => props.onError,
  });

  const [armed, setArmed] = createSignal<number | undefined>(undefined);
  let disarming: ReturnType<typeof setTimeout> | undefined;
  const arm = (at: number | undefined) => {
    clearTimeout(disarming);
    setArmed(at);
    if (at !== undefined) disarming = setTimeout(() => setArmed(undefined), armedTime);
  };
  onCleanup(() => clearTimeout(disarming));
  const confirm = () => {
    arm(undefined);
    action.start();
  };
  const pressShortly = (event: MouseEvent) => {
    event.preventDefault();
    const now = performance.now();
    const press = shortPressOn(armAt(armed(), now), action.takesAPress());
    if (press === "confirms") confirm();
    else if (press === "arms") arm(now);
  };

  const [button, setButton] = createSignal<HTMLElement | undefined>(undefined);
  const isDisabled = (element: HTMLElement) => element.matches(":disabled, [data-disabled]");
  createEffect(
    () => ({ element: button(), delay: props.holdDuration }),
    ({ element, delay }) => {
      if (element === undefined) return undefined;
      return bindHold(element, {
        delay,
        disabled: () => isDisabled(element) || !action.takesAPress(),
        onPress: () => prepareAnnouncements(element.ownerDocument),
        onHold: confirm,
      });
    },
  );

  const given = {
    pending: children(() => props.pendingLabel),
    done: children(() => props.doneLabel),
    failed: children(() => props.failedLabel),
  };
  const shown = (): Message => {
    const status = action.status();
    const pressedAt = armed();
    if (pressedAt !== undefined && (status === "idle" || status === "failed")) return "hint";
    return status === "idle" ? "label" : status;
  };
  const hasWords = (message: Message) =>
    message === "label" || message === "hint" || rendersSomething(given[message]());

  const isNamed = (message: Message) => message === "label" && !hasWords(shown());

  const messages: Partial<Record<Message, HTMLElement>> = {};
  createEffect(shown, (message, before) => {
    if (before === undefined || message === "label") return;
    const element = messages[message];
    if (element === undefined) return;
    announce(element.textContent ?? "", { doc: element.ownerDocument });
  });

  const hintId = createUniqueId();
  const description = () =>
    [props["aria-describedby"], shown() === "hint" ? undefined : hintId].filter(Boolean).join(" ");

  const drawn = (message: Message, content: () => JSX.Element) => (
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
      {content()}
    </span>
  );
  const withIcon = (message: keyof typeof given, icon: () => JSX.Element) =>
    drawn(message, () => (
      <>
        <span {...part("icon")} aria-hidden="true">
          {icon()}
        </span>
        {given[message]()}
      </>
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
      leftSection={props.leftSection}
      radius={props.radius}
      rightSection={props.rightSection}
      size={props.size}
      variant={props.variant}
      ref={untrack(() => [props.ref ?? [], setButton].flat())}
      aria-busy={action.status() === "pending" ? "true" : props["aria-busy"]}
      aria-disabled={action.takesAPress() ? props["aria-disabled"] : "true"}
      aria-describedby={description()}
      onClick={pressShortly}
    >
      <span {...part("messages")}>
        {drawn("label", () => props.children)}
        {drawn("hint", () => props.hint)}
        {withIcon("pending", () => (
          <Loader aria-hidden="true" color={loaderColor} size="1.25em" {...props.loaderProps} />
        ))}
        {withIcon("done", () => (
          <CheckIcon size="0.875em" />
        ))}
        {withIcon("failed", () => (
          <CloseIcon size="1em" />
        ))}
      </span>
    </Button>
  );
}

HoldConfirm.classes = {
  ...stableClassesLike("HoldConfirm", Button.classes),
  messages: stableClass("HoldConfirm", "messages"),
  message: stableClass("HoldConfirm", "message"),
  icon: stableClass("HoldConfirm", "icon"),
};
HoldConfirm.extend = extend<HoldConfirmProps>;
HoldConfirm.withProps = withProps(HoldConfirm);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    HoldConfirm: HoldConfirmProps;
  }
}
