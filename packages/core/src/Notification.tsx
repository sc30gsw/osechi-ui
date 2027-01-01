import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { isGiven } from "#/src/is-given.ts";
import { Loader, type LoaderProps } from "#/src/Loader.tsx";
import { notificationVariables } from "#/src/Notification.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  givenUnder,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { isLabel, labelFromTheme, themeEntryOf } from "#/src/theme-entry.ts";
import { finger, fingerRoom } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const transparent = '[data-variant="transparent"]';
const phone = "@media (max-width: 39.99rem)";
const auto = '[data-action-position="auto"]';
const right = '[data-action-position="right"]';
const bottom = '[data-action-position="bottom"]';

const styles = stylex.create({
  root: {
    "--notification-color": "var(--osechic-shade-filled)",
    "--notification-icon-bg": variantColors.background,
    "--notification-icon-color": variantColors.color,
    "--notification-radius": `var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]}))`,
    alignItems: "center",
    backgroundColor: tokens["--osechi-color-overlay"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: "var(--notification-radius)",
    borderStyle: "solid",
    borderWidth: { default: 0, "[data-with-border]": "0.0625rem" },
    boxShadow: tokens["--osechi-shadow-md"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    gap: tokens["--osechi-spacing-sm"],
    lineHeight: tokens["--osechi-line-height-sm"],
    overflow: "hidden",
    paddingBlock: tokens["--osechi-spacing-sm"],
    paddingInlineEnd: tokens["--osechi-spacing-sm"],
    paddingInlineStart: { default: "1.75rem", "[data-with-icon]": tokens["--osechi-spacing-md"] },
    position: "relative",
    "::before": {
      backgroundColor: "var(--notification-color)",
      borderRadius: "9999px",
      content: '""',
      display: { default: "block", "[data-with-icon]": "none" },
      insetBlock: tokens["--osechi-spacing-sm"],
      insetInlineStart: tokens["--osechi-spacing-sm"],
      position: "absolute",
      width: "0.25rem",
    },
  },
  icon: {
    alignItems: "center",
    backgroundColor: "var(--notification-icon-bg)",
    borderRadius: "9999px",
    boxSizing: "border-box",
    color: "var(--notification-icon-color)",
    display: "flex",
    flexShrink: 0,
    fontSize: { default: "1rem", [transparent]: "1.25rem" },
    height: "1.5rem",
    justifyContent: "center",
    lineHeight: 1,
    userSelect: "none",
    width: "1.5rem",
  },
  loader: {
    flexShrink: 0,
  },
  content: {
    alignItems: "center",
    columnGap: tokens["--osechi-spacing-sm"],
    display: { default: "flex", [auto]: { default: "flex", [phone]: "grid" }, [bottom]: "grid" },
    flexBasis: 0,
    flexGrow: 1,
    flexWrap: { default: "wrap", [right]: "nowrap" },
    gridTemplateColumns: "minmax(0, 1fr)",
    marginInlineEnd: {
      default: 0,
      "[data-action-position]:not(:last-child)": tokens["--osechi-spacing-xs"],
    },
    minWidth: 0,
    rowGap: tokens["--osechi-spacing-xs"],
  },
  body: {
    display: "flex",
    flexBasis: { default: 0, [auto]: "10rem" },
    flexDirection: "column",
    flexGrow: 1,
    gap: "0.125rem",
    minWidth: { default: 0, [right]: "min(50%, 10rem)" },
    overflow: "hidden",
    "::before": {
      content: { default: null, [auto]: { default: '""', [phone]: "none" }, [right]: '""' },
      display: "grid",
      gridTemplateColumns: "minmax(0, 10rem)",
      marginBlockEnd: "-0.125rem",
    },
  },
  title: {
    fontWeight: tokens["--osechi-font-weight-medium"],
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  description: {
    color: {
      default: tokens["--osechi-color-text"],
      "[data-with-title]": tokens["--osechi-color-muted"],
    },
    display: { default: null, ":empty": "none" },
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  action: {
    [fingerRoom.property]: { default: null, [finger.media]: fingerRoom.given },
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
    gap: tokens["--osechi-spacing-sm"],
    minWidth: 0,
  },
  closeButton: {
    backgroundColor: {
      default: null,
      [transparent]: "transparent",
      [`${transparent}:hover:not(:disabled, [data-disabled])`]: {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default"],
      },
      [`${transparent}:active:not(:disabled, [data-disabled])`]: tokens["--osechi-color-default"],
    },
    color: {
      default: null,
      [transparent]: tokens["--osechi-color-muted"],
      [`${transparent}:hover:not(:disabled, [data-disabled])`]: {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-text"],
      },
      [`${transparent}:active:not(:disabled, [data-disabled])`]: tokens["--osechi-color-text"],
    },
    flexShrink: 0,
  },
});

const actionPositions = ["auto", "right", "bottom"] as const;
const variantsOfNotification = ["filled", "light", "transparent"] as const;

export type NotificationProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<(typeof variantsOfNotification)[number]> & {
    radius?: VariableProp<typeof notificationVariables, "notification-radius">;
    /** Not written as the `title` attribute. A theme's `defaultProps` and `withProps` take it only as text or `false`. */
    title?: JSX.Element;
    children?: JSX.Element;
    /** Drawn before the text in place of the line. */
    icon?: JSX.Element;
    /** Draws a `Loader` in place of the `icon` or the line. */
    loading?: boolean;
    withBorder?: boolean;
    /** On unless `false`. */
    withCloseButton?: boolean;
    /** Called when the user presses the close button, after the `onClick` in `closeButtonProps`. The notification stays on the page until the app removes it. */
    onClose?: () => void;
    /** Without an `aria-label` here, or with a blank one, the button is named by the `aria-label` the theme gives `CloseButton`, or `Close`. */
    closeButtonProps?: CloseButtonProps;
    /** What the user can do about the message, such as a `Button` of size `sm`, drawn after the text. On a touch screen a small `Button` or `IconButton` in it is easier to press: its press area grows to 40 pixels, or to the room between two. A press does not call `onClose`. A theme's `defaultProps` and `withProps` take it only as text or `false`. */
    action?: JSX.Element;
    /** Where the action stands. `auto` puts it after the text, and under it on a phone or with little room. `right` keeps it after the text at every width, and `bottom` under it. */
    actionPosition?: (typeof actionPositions)[number];
    /** The `Loader` takes the notification's colour, except with `unstyled`, unless `color` is given here or in the theme's `defaultProps` of `Loader`. */
    loaderProps?: LoaderProps;
  }
>;

const unlistedVariant = "filled";
const defaults = defaultsOf<NotificationProps>(notificationVariables)({
  variant: unlistedVariant,
  withCloseButton: true,
  actionPosition: "auto",
});

export function Notification(rawProps: NotificationProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const title = children(() => props.title);
  const icon = children(() => props.icon);
  const hasTitle = () => rendersSomething(title());
  const hasIcon = () => rendersSomething(icon());
  const action = children(() => props.action);
  const hasAction = () => rendersSomething(action());
  const shownPosition = () => (hasAction() ? props.actionPosition : undefined);
  const closeButtonProps = createMemo(() => props.closeButtonProps, { lazy: true });
  const loaderProps = createMemo(() => props.loaderProps, { lazy: true });
  const loaderColor = (): LoaderProps["color"] => {
    const given = loaderProps()?.color;
    if (isGiven(given)) return given;
    if (props.unstyled) return undefined;
    const fromTheme = themeEntryOf(theme(), "Loader").defaultProps["color"];
    return isGiven(fromTheme) ? undefined : "var(--notification-color)";
  };
  const { root, part } = createParts(notificationVariables, styles, props, {
    keep: [
      "title",
      "children",
      "icon",
      "loading",
      "withBorder",
      "withCloseButton",
      "onClose",
      "action",
      "actionPosition",
      "closeButtonProps",
      "loaderProps",
    ],
    drawnByComponents: ["loader", "closeButton"],
    variables: { "notification-radius": "radius" },
    color: { variants: variantsOfNotification, default: unlistedVariant } satisfies ColorOption,
    mod: () => ({
      "with-icon": Boolean(props.loading) || hasIcon(),
      "with-border": props.withBorder,
    }),
    own: { role: "alert" },
    attributesOf: {
      closeButton: () => ({
        "aria-label":
          [
            givenUnder(closeButtonProps(), "aria-label"),
            labelFromTheme(theme(), "CloseButton"),
          ].find(isLabel) ?? "Close",
      }),
    },
  });
  return (
    <div {...root}>
      <Show
        when={props.loading}
        fallback={
          <Show when={hasIcon()}>
            <div {...part("icon")} data-variant={props.variant}>
              {icon()}
            </div>
          </Show>
        }
      >
        <Loader
          unstyled={props.unstyled}
          {...part("loader", () => loaderProps())}
          color={loaderColor()}
        />
      </Show>
      <div {...part("content")} data-action-position={shownPosition()}>
        <div {...part("body")} data-action-position={shownPosition()}>
          <Show when={hasTitle()}>
            <div {...part("title")}>{title()}</div>
          </Show>
          <div {...part("description")} data-with-title={hasTitle() ? "" : undefined}>
            {props.children}
          </div>
        </div>
        <Show when={hasAction()}>
          <div {...part("action")}>{action()}</div>
        </Show>
      </div>
      <Show when={props.withCloseButton}>
        <CloseButton
          unstyled={props.unstyled}
          variant="transparent"
          size="sm"
          iconSize={16}
          {...part("closeButton", () => closeButtonProps())}
          onClick={(event) => {
            callHandler(closeButtonProps()?.onClick, event);
            props.onClose?.();
          }}
        />
      </Show>
    </div>
  );
}

Notification.classes = {
  root: stableClass("Notification", "root"),
  icon: stableClass("Notification", "icon"),
  loader: stableClass("Notification", "loader"),
  content: stableClass("Notification", "content"),
  body: stableClass("Notification", "body"),
  title: stableClass("Notification", "title"),
  description: stableClass("Notification", "description"),
  action: stableClass("Notification", "action"),
  closeButton: stableClass("Notification", "closeButton"),
};
Notification.extend = extend<NotificationProps>;
Notification.withProps = withProps(Notification);
