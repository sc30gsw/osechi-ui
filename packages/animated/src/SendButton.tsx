import {
  Button,
  type ButtonProps,
  CheckIcon,
  CloseIcon,
  Loader,
  type LoaderProps,
} from "@osechi/core";
import {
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
import { createEffect, createSignal, untrack } from "solid-js";
import { type ActionStatus, takesAPress } from "#/src/internal-action-states.ts";
import { createActionWords, type Message } from "#/src/internal-action-words.ts";
import { createAction } from "#/src/internal-action.ts";
import { ignoreHeldEnter, isDisabled } from "#/src/internal-arm.ts";
import { buttonClassesWithoutLoader } from "#/src/internal-button-classes.ts";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const canHover = "@media (hover: hover)";
const onRightToLeft = `:where(${writingDirection.rightToLeft})`;

const isPending = '[data-status="pending"]';
const isAway = '[data-status]:not([data-status="idle"])';

const wholeWidth = "calc(100% + 0.125rem)";
const thinBorder = `0.0625rem solid ${variantColors.border}`;
const arcOut = "translate(calc(1.1em * var(--send-direction)), -0.5em)";
const arcIn = "translate(calc(-1.1em * var(--send-direction)), 0.35em)";
const climbing = "rotate(calc(-18deg * var(--send-direction)))";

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
    "--send-direction": { default: "1", [onRightToLeft]: "-1" },
    backgroundColor: {
      default: null,
      [isAway]: "transparent",
    },
    backgroundImage: { default: null, [isAway]: "none" },
    borderColor: { default: null, [isAway]: "transparent" },
    boxShadow: { default: null, [isAway]: "none" },
    isolation: "isolate",
    outlineStyle: { default: null, [isAway]: "none" },
    pointerEvents: {
      default: null,
      '[data-status="pending"]': "none",
      '[data-status="done"]': "none",
    },
    "::before": {
      backgroundColor: {
        default: variantColors.background,
        ":hover": { default: null, [canHover]: variantColors.hover },
      },
      backgroundImage: variantColors.image,
      "border-block": thinBorder,
      "border-inline": thinBorder,
      borderRadius: "inherit",
      boxSizing: "border-box",
      content: '""',
      insetBlock: "-0.0625rem",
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
        [isPending]: { default: "var(--button-height)", [reducedMotion]: wholeWidth },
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
    transitionProperty: { default: "opacity, visibility", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    visibility: { default: "hidden", "[data-shown]": "visible" },
  },
  icon: {
    animationDelay: { default: null, '[data-flight="on-its-way"]': "150ms" },
    animationDuration: { default: null, '[data-flight="on-its-way"]': "1.8s" },
    animationFillMode: { default: null, '[data-flight="on-its-way"]': "both" },
    animationIterationCount: { default: null, '[data-flight="on-its-way"]': "infinite" },
    animationName: {
      default: null,
      '[data-flight="on-its-way"]': { default: flight, [reducedMotion]: "none" },
    },
    animationTimingFunction: { default: null, '[data-flight="on-its-way"]': "ease-in-out" },
    display: {
      default: "inline-flex",
      '[data-flight="on-its-way"]': { default: null, [reducedMotion]: "none" },
    },
    flexShrink: 0,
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
  loader: {
    display: { default: "none", [reducedMotion]: "inline-flex" },
    flexShrink: 0,
  },
  words: {
    clipPath: { default: "inset(50%)", [reducedMotion]: "none" },
    height: { default: 1, [reducedMotion]: "auto" },
    overflow: { default: "hidden", [reducedMotion]: "visible" },
    position: { default: "absolute", [reducedMotion]: "static" },
    whiteSpace: "nowrap",
    width: { default: 1, [reducedMotion]: "auto" },
  },
});

type Sends =
  | {
      /** `submit` leaves the sending to the form, and then takes the `status` of the app and no `onSend`. */
      type: "submit";
      onSend?: never;
      status: ActionStatus;
    }
  | {
      type?: "button";
      /** Runs on a press. The button is `pending` until its promise settles, for 300 ms at least. */
      onSend: () => unknown;
      /** Where the sending is, for an app that holds it. The promise of `onSend` and `resetAfter` then change nothing. */
      status?: ActionStatus;
    };

export type SendButtonProps = Sends &
  Omit<
    ElementProps<
      "button",
      typeof styles,
      {
        /** Stands before the label, and flies off while the button sends. Without it a paper plane does. */
        icon?: JSX.Element;
        /** Names the button while only its icon shows, and is read out. */
        pendingLabel: string;
        /** Shown beside a tick once it is sent, and read out. */
        doneLabel: JSX.Element;
        /** Shown beside a cross once it has failed, and read out. */
        failedLabel: JSX.Element;
        /** How long `done` stays before the button can be used again, in milliseconds. `Infinity` keeps it for ever. Read when the sending ends. */
        resetAfter?: number;
        /** Called with what `onSend` threw, or what its promise was refused with. Without it the page reports the error. */
        onError?: (error: unknown) => void;
        /** Not taken. Use `onSend`. */
        onClick?: never;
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
    >,
    "type"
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
      style={{ transform: "scaleX(var(--send-direction, 1))" }}
      viewBox="0 0 16 16"
      width="1.125em"
    >
      <path d="M1.75 2.5 14.5 8 1.75 13.5 4 8ZM4 8h5" />
    </svg>
  );
}

function leaveTheFocusInItsField(event: MouseEvent): void {
  const focused = (event.currentTarget as Element).ownerDocument.activeElement;
  if (focused?.matches(":read-write")) event.preventDefault();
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
    mod: () => ({ status: action.status() }),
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

  const [button, setButton] = createSignal<HTMLElement | undefined>(undefined);
  createEffect(button, (element) => {
    if (element === undefined) return undefined;
    element.addEventListener("keydown", ignoreHeldEnter);
    element.addEventListener("mousedown", leaveTheFocusInItsField);
    return () => {
      element.removeEventListener("keydown", ignoreHeldEnter);
      element.removeEventListener("mousedown", leaveTheFocusInItsField);
    };
  });

  const send = (event: MouseEvent & { readonly currentTarget: Element }) => {
    if (isDisabled(event.currentTarget) || !action.canStart()) {
      event.preventDefault();
      return;
    }
    prepareAnnouncements(event.currentTarget.ownerDocument);
    if (props.type !== "submit") action.start();
  };

  const { shown, given, keep } = createActionWords({
    status: action.status,
    isArmed: () => false,
    pendingLabel: () => props.pendingLabel,
    doneLabel: () => props.doneLabel,
    failedLabel: () => props.failedLabel,
  });
  const drawn = (message: Message, content: () => JSX.Element) => (
    <span
      {...part("message")}
      ref={(element) => keep(message, element)}
      data-message={message}
      data-shown={shown() === message ? "" : undefined}
      hidden={props.unstyled === true && shown() !== message}
    >
      {content()}
    </span>
  );
  const withIcon = (
    icon: () => JSX.Element,
    words: () => JSX.Element,
    flying?: () => "leaving" | "on-its-way" | undefined,
  ) => (
    <>
      <span {...part("icon")} aria-hidden="true" data-flight={flying?.()}>
        {icon()}
      </span>
      {words()}
    </>
  );
  const sentIcon = () => props.icon ?? <PaperPlane />;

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
      ref={untrack(() => [props.ref ?? [], setButton].flat())}
      aria-busy={action.status() === "pending" ? "true" : props["aria-busy"]}
      aria-disabled={takesAPress(action.status()) ? props["aria-disabled"] : "true"}
      onClick={send}
    >
      <span {...part("messages")}>
        {drawn("label", () =>
          withIcon(
            sentIcon,
            () => props.children,
            () => (action.status() === "pending" ? "leaving" : undefined),
          ),
        )}
        {drawn("pending", () =>
          withIcon(
            sentIcon,
            () => (
              <>
                <span {...part("loader")} aria-hidden="true" hidden={props.unstyled}>
                  <Loader
                    color={loaderColor}
                    size="1.25em"
                    unstyled={props.unstyled}
                    {...props.loaderProps}
                  />
                </span>
                <span {...part("words")}>{given.pending()}</span>
              </>
            ),
            () => "on-its-way",
          ),
        )}
        {drawn("done", () => withIcon(() => <CheckIcon size="0.875em" />, given.done))}
        {drawn("failed", () => withIcon(() => <CloseIcon size="1em" />, given.failed))}
      </span>
    </Button>
  );
}

SendButton.classes = {
  ...stableClassesLike("SendButton", drawnClasses),
  messages: stableClass("SendButton", "messages"),
  message: stableClass("SendButton", "message"),
  icon: stableClass("SendButton", "icon"),
  loader: stableClass("SendButton", "loader"),
  words: stableClass("SendButton", "words"),
};
SendButton.extend = extend<SendButtonProps>;
SendButton.withProps = withProps(SendButton);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    SendButton: SendButtonProps;
  }
}
