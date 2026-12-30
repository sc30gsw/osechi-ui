import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId, Show } from "solid-js";
import { alertVariables } from "#/src/Alert.variables.ts";
import { CloseButton } from "#/src/CloseButton.tsx";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";
import { useTheme } from "#/src/theme-context.ts";
import { isLabel, labelFromTheme } from "#/src/theme-entry.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantBorder } from "#/src/variant-border.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const closeButtonVariant = '[data-variant="transparent"]';

const styles = stylex.create({
  root: {
    "--alert-bd": variantBorder.plain,
    "--alert-bg": {
      default: variantColors.background,
      '[data-variant="default"]': tokens["--osechi-color-surface"],
      '[data-variant="light"]': tokens["--osechi-color-surface"],
    },
    "--alert-color": variantColors.color,
    "--alert-radius": `var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]}))`,
    backgroundColor: "var(--alert-bg)",
    "border-block": "var(--alert-bd)",
    "border-inline": "var(--alert-bd)",
    borderRadius: "var(--alert-radius)",
    boxShadow: {
      default: null,
      '[data-variant="default"]': tokens["--osechi-shadow-sm"],
      '[data-variant="light"]': tokens["--osechi-shadow-sm"],
      '[data-variant="white"]': tokens["--osechi-shadow-sm"],
    },
    boxSizing: "border-box",
    color: "var(--alert-color)",
    fontFamily: tokens["--osechi-font-family"],
    overflow: "hidden",
    paddingBlock: tokens["--osechi-spacing-sm"],
    paddingInline: tokens["--osechi-spacing-md"],
    position: "relative",
  },
  wrapper: {
    display: "flex",
    gap: tokens["--osechi-spacing-md"],
  },
  icon: {
    alignItems: "center",
    display: "flex",
    flexShrink: 0,
    height: "1.5rem",
    justifyContent: "center",
    lineHeight: 1,
    userSelect: "none",
    width: "1.5rem",
  },
  body: {
    display: "flex",
    flexBasis: 0,
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
  title: {
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: "1.5rem",
  },
  label: {
    display: "block",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  message: {
    color: {
      default: tokens["--osechi-color-muted"],
      '[data-variant="filled"]': "inherit",
      '[data-variant="outline"]': tokens["--osechi-color-text"],
      '[data-variant="transparent"]': tokens["--osechi-color-text"],
    },
    fontSize: tokens["--osechi-font-size-sm"],
    lineHeight: "1.25rem",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  closeButton: {
    backgroundColor: {
      default: null,
      [closeButtonVariant]: "transparent",
      [`${closeButtonVariant}:hover:not(:disabled, [data-disabled])`]: {
        default: null,
        "@media (hover: hover)": variantColors.hover,
      },
      [`${closeButtonVariant}:active:not(:disabled, [data-disabled])`]: variantColors.hover,
    },
    color: {
      default: null,
      [closeButtonVariant]: "inherit",
    },
    flexShrink: 0,
  },
});

const variantsOfAlert = ["filled", "light", "outline", "default", "transparent", "white"] as const;

export type AlertProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<(typeof variantsOfAlert)[number]> & {
    /** Names the root. The ids of the title and the message follow it, `<id>-title` and `<id>-body`. */
    id?: string;
    radius?: VariableProp<typeof alertVariables, "alert-radius">;
    /** The heading of the alert, and its accessible name. It is not written as the `title` attribute. A theme's `defaultProps` and `withProps` take it only as text or `false`. */
    title?: JSX.Element;
    icon?: JSX.Element;
    /** The message, and the accessible description of the alert. */
    children?: JSX.Element;
    /** Shows a close button. The alert stays on the page until the app removes it in `onClose`. */
    withCloseButton?: boolean;
    /** Called when the user presses the close button. */
    onClose?: () => void;
    /** The accessible name of the close button. Not given or blank, it is the `aria-label` the theme gives `CloseButton`, or `Close`. */
    closeButtonLabel?: string;
  }
>;

const unlistedVariant = "light";
const defaults = defaultsOf<AlertProps>(alertVariables)({
  variant: unlistedVariant,
  withCloseButton: false,
});

export function Alert(rawProps: AlertProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const generatedId = createUniqueId();
  const id = () => textId(props.id) ?? generatedId;
  const title = children(() => props.title);
  const icon = children(() => props.icon);
  const message = children(() => props.children);
  const hasTitle = () => rendersSomething(title());
  const hasMessage = () => rendersSomething(message());
  const titleId = () => `${id()}-title`;
  const messageId = () => `${id()}-body`;
  const { root, part } = createParts(alertVariables, styles, props, {
    keep: ["id", "title", "icon", "children", "withCloseButton", "onClose", "closeButtonLabel"],
    drawnByComponents: ["closeButton"],
    variables: { "alert-radius": "radius" },
    color: { variants: variantsOfAlert, default: unlistedVariant } satisfies ColorOption,
    own: {
      get id() {
        return id();
      },
      role: "alert",
      get "aria-labelledby"() {
        return hasTitle() ? titleId() : undefined;
      },
      get "aria-describedby"() {
        return hasMessage() ? messageId() : undefined;
      },
    },
    attributesOf: {
      closeButton: () => ({
        "aria-label": isLabel(props.closeButtonLabel) ? props.closeButtonLabel : undefined,
      }),
    },
  });
  return (
    <div {...root}>
      <div {...part("wrapper")}>
        <Show when={rendersSomething(icon())}>
          <div {...part("icon")}>{icon()}</div>
        </Show>
        <div {...part("body")}>
          <Show when={hasTitle()}>
            <div {...part("title")} data-with-close-button={props.withCloseButton ? "" : undefined}>
              <span {...part("label")} id={titleId()}>
                {title()}
              </span>
            </div>
          </Show>
          <Show when={hasMessage()}>
            <div {...part("message")} id={messageId()} data-variant={props.variant}>
              {message()}
            </div>
          </Show>
        </div>
        <Show when={props.withCloseButton}>
          <CloseButton
            aria-label={labelFromTheme(theme(), "CloseButton") ?? "Close"}
            {...part("closeButton")}
            size="sm"
            variant="transparent"
            unstyled={props.unstyled}
            onClick={() => props.onClose?.()}
          />
        </Show>
      </div>
    </div>
  );
}

Alert.classes = {
  root: stableClass("Alert", "root"),
  wrapper: stableClass("Alert", "wrapper"),
  icon: stableClass("Alert", "icon"),
  body: stableClass("Alert", "body"),
  title: stableClass("Alert", "title"),
  label: stableClass("Alert", "label"),
  message: stableClass("Alert", "message"),
  closeButton: stableClass("Alert", "closeButton"),
};
Alert.extend = extend<AlertProps>;
Alert.withProps = withProps(Alert);
