import { Button, type ButtonProps, CheckIcon, Loader, type LoaderProps } from "@osechi/core";
import {
  callHandler,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  prepareAnnouncements,
  stableClass,
  stableClassesLike,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { variantColors } from "@osechi/core/authoring/variant-colors.stylex";
import { writingDirection } from "@osechi/core/authoring/writing-direction.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { type ActionStatus, takesAPress } from "#/src/internal-action-states.ts";
import { createActionWords, type Message } from "#/src/internal-action-words.ts";
import { CrossIcon } from "#/src/internal-cross-icon.tsx";
import { createAction } from "#/src/internal-action.ts";
import { ignoreHeldEnter, isDisabled } from "#/src/internal-arm.ts";
import { buttonClassesWithoutLoader } from "#/src/internal-button-classes.ts";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const canHover = "@media (hover: hover)";
const freeColors = "@media (forced-colors: none)";
const forcedColors = "@media (forced-colors: active)";
const onRightToLeft = `:where(${writingDirection.rightToLeft})`;

const isPending = '[data-status="pending"]';
const isDone = '[data-status="done"]';
const isBusy = `:is(${isPending}, ${isDone}):not(:disabled, [data-disabled])`;
const takesAPointer = '[data-status="failed"]:hover:not(:disabled, [data-disabled])';
const isUnseen = "[data-unseen]";
const isTheFlier = ':is([data-flight="on-its-way"], [data-flight="landed"])';
const isTheTick = '[data-outcome="done"]';
const isTheCross = '[data-outcome="failed"]';
const isAnOutcome = "[data-outcome]";
const isAway = '[data-status]:not([data-status="idle"])';

const edge = "var(--joined-edge, 0.0625rem)";
const wholeWidth = `calc(100% + 2 * ${edge})`;
const narrowWidth = "var(--joined-width, var(--button-height))";
const arcOut = "translate(calc(1.1em * var(--flight-direction)), -0.5em)";
const arcIn = "translate(calc(-1.1em * var(--flight-direction)), 0.35em)";
const climbing = "rotate(calc(-18deg * var(--flight-direction)))";

const flight = stylex.keyframes({
  "0%": { opacity: 0, transform: `${arcIn} ${climbing}` },
  "18%": { opacity: 1 },
  "30%": { transform: "none" },
  "62%": { transform: "none" },
  "78%": { opacity: 1 },
  "92%": { opacity: 0, transform: `${arcOut} ${climbing}` },
  "100%": { opacity: 0, transform: `${arcOut} ${climbing}` },
});

const styles = stylex.create({
  root: {
    "--button-bd": {
      default: null,
      [isAway]: { default: `${edge} solid transparent`, [forcedColors]: `${edge} solid Canvas` },
    },
    "--send-direction": { default: "1", [onRightToLeft]: "-1" },
    backgroundColor: { default: null, [isAway]: "transparent" },
    backgroundImage: { default: null, [isAway]: "none" },
    borderColor: { default: null, [isAway]: { [freeColors]: "transparent" } },
    boxShadow: { default: null, [isAway]: "none" },
    cursor: { default: null, [isPending]: "default", [isDone]: "default" },
    isolation: "isolate",
    opacity: { default: null, [isBusy]: 1 },
    outlineStyle: { default: null, [isAway]: "none" },
    transform: { default: null, [isPending]: "none", [isDone]: "none" },
    "::before": {
      backgroundColor: {
        default: variantColors.background,
        [takesAPointer]: { default: null, [canHover]: variantColors.hover },
      },
      backgroundImage: variantColors.image,
      borderColor: variantColors.border,
      borderRadius: "inherit",
      borderStyle: "solid",
      borderWidth: edge,
      boxShadow: "var(--lone-shadow, var(--joined-shadow, none))",
      boxSizing: "border-box",
      content: '""',
      insetBlock: `calc(-1 * ${edge})`,
      left: "50%",
      outlineColor: focusRing.color,
      outlineOffset: focusRing.outside,
      outlineStyle: { default: "none", ":focus-visible": "solid" },
      opacity: { default: 0, [isAway]: 1 },
      outlineWidth: focusRing.width,
      pointerEvents: "none",
      position: "absolute",
      transform: "translateX(-50%)",
      transitionDuration: tokens["--osechi-duration-normal"],
      transitionProperty: { default: "width", [reducedMotion]: "none" },
      transitionTimingFunction: tokens["--osechi-ease-out"],
      width: {
        default: wholeWidth,
        [isPending]: { default: narrowWidth, [reducedMotion]: wholeWidth },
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
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "opacity, visibility",
      "[data-shown]": { default: "opacity", [reducedMotion]: "none" },
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    visibility: { default: "hidden", "[data-named]": "visible", "[data-shown]": "visible" },
  },
  icon: {
    alignItems: "center",
    backgroundColor: {
      default: null,
      [isTheTick]: tokens["--osechi-color-green-6"],
      [isTheCross]: tokens["--osechi-color-red-6"],
    },
    borderRadius: { default: null, [isAnOutcome]: "50%" },
    color: {
      default: null,
      [isTheTick]: tokens["--osechi-color-green-contrast"],
      [isTheCross]: tokens["--osechi-color-red-contrast"],
    },
    height: { default: null, [isAnOutcome]: "1.25em" },
    justifyContent: "center",
    width: { default: null, [isAnOutcome]: "1.25em" },
    "--flight-direction": {
      default: "var(--send-direction)",
      "[data-mirrored]": "1",
    },
    animationDelay: "150ms",
    animationDuration: "1.8s",
    animationFillMode: "both",
    animationIterationCount: "infinite",
    animationName: {
      default: "none",
      '[data-flight="on-its-way"]': { default: flight, [reducedMotion]: "none" },
    },
    animationTimingFunction: "ease-in-out",
    display: {
      default: "inline-flex",
      [isTheFlier]: { default: null, [reducedMotion]: "none" },
    },
    flexShrink: 0,
    opacity: { default: null, '[data-flight="landed"]': 0 },
    scale: { default: null, "[data-mirrored]": "var(--send-direction) 1" },
    transform: {
      default: null,
      '[data-flight="leaving"]': {
        default: `${arcOut} ${climbing}`,
        [reducedMotion]: "none",
      },
    },
    transitionDuration: {
      default: null,
      '[data-flight="leaving"]': tokens["--osechi-duration-normal"],
    },
    transitionProperty: { default: null, '[data-flight="leaving"]': "transform" },
  },
  spinner: {
    display: { default: "none", [reducedMotion]: "inline-flex" },
    flexShrink: 0,
  },
  words: {
    clipPath: { default: null, [isUnseen]: { default: "inset(50%)", [reducedMotion]: "none" } },
    height: { default: null, [isUnseen]: { default: 1, [reducedMotion]: "auto" } },
    overflow: { default: null, [isUnseen]: { default: "hidden", [reducedMotion]: "visible" } },
    position: { default: null, [isUnseen]: { default: "absolute", [reducedMotion]: "static" } },
    width: { default: null, [isUnseen]: { default: 1, [reducedMotion]: "auto" } },
  },
});

type Sends =
  | {
      /** `submit` leaves the sending to the form, and then takes the `status` of the app and no `onSend`. */
      type: "submit";
      onSend?: never;
      onError?: never;
      resetAfter?: never;
      status: ActionStatus;
    }
  | {
      type?: "button";
      /** Runs on a press. The button is `pending` until its promise settles, for 300 ms at least. A text field that has the focus keeps it, so its `change` has not fired yet: read what its `input` gave. */
      onSend: () => unknown;
      /** Where the sending is, for an app that holds it, and always with `submit`. The promise of `onSend` and `resetAfter` then change nothing. */
      status?: ActionStatus;
      /** How long `done` stays before the button can be used again, in milliseconds. `Infinity` keeps it for ever. Read when the sending ends. */
      resetAfter?: number;
      /** Called with what `onSend` threw, or what its promise was refused with. Without it the page reports the error. */
      onError?: (error: unknown) => void;
    };

export type SendButtonProps = ElementProps<
  "button",
  typeof styles,
  Sends & {
    /** Draws what stands before the label, and once more what flies off while the button sends. Without it a paper plane does. A function, since both are on the page at once. */
    icon?: () => JSX.Element;
    /** Names the button while it sends, and is read out. Shown only where the user asks for less motion, and with `unstyled`. Give it text, which is what is read. */
    pendingLabel: JSX.Element;
    /** Shown beside a tick on a green disc once it is sent, and read out. */
    doneLabel: JSX.Element;
    /** Shown beside a cross on a red disc once it has failed, and read out. */
    failedLabel: JSX.Element;
    /** Not taken. Use `onSend`. */
    onClick?: never;
    /** Not taken. The shape that narrows cannot follow it. Use `variant` and `color`. */
    bd?: never;
    /** Not taken. The shape that narrows cannot follow it. Use `variant` and `color`. */
    bg?: never;
    autoContrast?: ButtonProps["autoContrast"];
    children?: ButtonProps["children"];
    color?: ButtonProps["color"];
    disabled?: ButtonProps["disabled"];
    fullWidth?: ButtonProps["fullWidth"];
    gradient?: ButtonProps["gradient"];
    loaderProps?: ButtonProps["loaderProps"];
    radius?: ButtonProps["radius"];
    size?: ButtonProps["size"];
    variant?: ButtonProps["variant"];
  },
  Exclude<keyof typeof buttonClassesWithoutLoader, "root" | "section">
>;

const defaults = defaultsOf<SendButtonProps>("SendButton")({ resetAfter: 2000 });

const leastPending = 300;
const loaderColor: LoaderProps["color"] = "currentColor";

const { section: _section, ...drawnClasses } = buttonClassesWithoutLoader;

function PaperPlane(): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="1.125em"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="1.5"
      viewBox="0 0 16 16"
      width="1.125em"
    >
      <path d="M1.75 2.5 14.5 8 1.75 13.5 4 8ZM4 8h5" />
    </svg>
  );
}

function leaveTheFocusInItsField(event: MouseEvent): void {
  const tree = (event.currentTarget as Element).getRootNode() as Document | ShadowRoot;
  if (tree.activeElement?.matches(":read-write")) event.preventDefault();
}

export function SendButton(rawProps: SendButtonProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("SendButton", styles, props, {
    keep: [
      "onSend",
      "icon",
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
      "loaderProps",
      "radius",
    ],
    mod: () => ({ status: action.status(), fills: true }),
    wraps: Object.keys(drawnClasses),
  });
  const action = createAction({
    run: async () => {
      const shownLongEnough = new Promise((resolve) => setTimeout(resolve, leastPending));
      try {
        await props.onSend?.();
      } finally {
        await shownLongEnough;
      }
    },
    status: () => props.status,
    resetAfter: () => props.resetAfter,
    onError: () => props.onError,
  });

  const send = (event: MouseEvent & { readonly currentTarget: Element }) => {
    if (isDisabled(event.currentTarget) || !action.canStart()) {
      event.preventDefault();
      return;
    }
    prepareAnnouncements(event.currentTarget.ownerDocument);
    if (props.type !== "submit") action.start();
  };

  const { shown, given, hasWords, keep } = createActionWords({
    status: action.status,
    isArmed: () => false,
    hint: () => undefined,
    pendingLabel: () => props.pendingLabel,
    doneLabel: () => props.doneLabel,
    failedLabel: () => props.failedLabel,
  });
  const isNamed = (message: Message) => message === "label" && !hasWords(shown());
  const drawn = (
    message: Message,
    icon: () => JSX.Element,
    words: () => JSX.Element,
    flight?: () => "leaving" | "on-its-way" | "landed" | undefined,
  ) => (
    <span
      {...part("message")}
      data-message={message}
      data-named={isNamed(message) ? "" : undefined}
      data-shown={shown() === message ? "" : undefined}
      hidden={props.unstyled === true && shown() !== message && !isNamed(message)}
    >
      <span
        {...part("icon")}
        aria-hidden="true"
        data-flight={flight?.()}
        data-outcome={message === "done" || message === "failed" ? message : undefined}
        data-mirrored={flight !== undefined && props.icon === undefined ? "" : undefined}
      >
        {icon()}
      </span>
      {words()}
    </span>
  );
  const wordsOf = (message: Exclude<Message, "label" | "hint">) => (
    <span
      {...part("words")}
      ref={(element) => keep(message, element)}
      data-unseen={message === "pending" ? "" : undefined}
    >
      {given[message]()}
    </span>
  );
  const sentIcon = () => (props.icon ?? PaperPlane)();
  const isPendingNow = () => action.status() === "pending";

  return (
    <Button
      {...root}
      autoContrast={props.autoContrast}
      color={props.color}
      disabled={props.disabled}
      fullWidth={props.fullWidth}
      gradient={props.gradient}
      radius={props.radius}
      size={props.size}
      variant={props.variant}
      aria-busy={isPendingNow() ? "true" : props["aria-busy"]}
      aria-disabled={takesAPress(action.status()) ? props["aria-disabled"] : "true"}
      onClick={send}
      onKeyDown={(event: KeyboardEvent) => {
        callHandler(props.onKeyDown, event);
        ignoreHeldEnter(event);
      }}
      onMouseDown={(event: MouseEvent) => {
        callHandler(props.onMouseDown, event);
        leaveTheFocusInItsField(event);
      }}
    >
      <span {...part("messages")}>
        {drawn(
          "label",
          sentIcon,
          () => props.children,
          () => (isPendingNow() ? "leaving" : undefined),
        )}
        {drawn(
          "pending",
          sentIcon,
          () => (
            <>
              <span {...part("spinner")} aria-hidden="true" hidden={props.unstyled}>
                <Loader
                  color={loaderColor}
                  size="1.25em"
                  unstyled={props.unstyled}
                  {...props.loaderProps}
                />
              </span>
              {wordsOf("pending")}
            </>
          ),
          () => (isPendingNow() ? "on-its-way" : "landed"),
        )}
        {drawn(
          "done",
          () => (
            <CheckIcon height="0.75em" width="0.75em" />
          ),
          () => wordsOf("done"),
        )}
        {drawn(
          "failed",
          () => (
            <CrossIcon />
          ),
          () => wordsOf("failed"),
        )}
      </span>
    </Button>
  );
}

SendButton.classes = {
  ...stableClassesLike("SendButton", drawnClasses),
  messages: stableClass("SendButton", "messages"),
  message: stableClass("SendButton", "message"),
  icon: stableClass("SendButton", "icon"),
  spinner: stableClass("SendButton", "spinner"),
  words: stableClass("SendButton", "words"),
};
SendButton.extend = extend<SendButtonProps>;
SendButton.withProps = withProps(SendButton);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    SendButton: SendButtonProps;
  }
}
