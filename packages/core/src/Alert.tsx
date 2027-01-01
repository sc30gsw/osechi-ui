import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, createUniqueId, Show } from "solid-js";
import { alertVariables } from "#/src/Alert.variables.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { givenUnder } from "#/src/part-attributes.ts";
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
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const closeButtonVariant = '[data-variant="transparent"]';

const styles = stylex.create({
  root: {
    "--alert-bd": variantBorder.plain,
    "--alert-bg": {
      default: variantColors.background,
      '[data-variant="default"]': tokens["--osechi-color-surface"],
      '[data-variant="light"]': tokens["--osechi-color-surface"],
    },
    "--alert-close-size": {
      default: "1.375rem",
      '[data-size="xs"]': "1.125rem",
      '[data-size="sm"]': "1.25rem",
      '[data-size="lg"]': "1.75rem",
      '[data-size="xl"]': "2.125rem",
    },
    "--alert-color": variantColors.color,
    "--alert-fz": {
      default: tokens["--osechi-font-size-sm"],
      '[data-size="xs"]': tokens["--osechi-font-size-xs"],
      '[data-size="lg"]': tokens["--osechi-font-size-md"],
      '[data-size="xl"]': tokens["--osechi-font-size-lg"],
    },
    "--alert-gap": {
      default: tokens["--osechi-spacing-md"],
      '[data-size="xs"]': "0.75rem",
      '[data-size="sm"]': "0.875rem",
      '[data-size="lg"]': "1.125rem",
      '[data-size="xl"]': "1.25rem",
    },
    "--alert-icon-size": {
      default: "1.5rem",
      '[data-size="xs"]': "1.25rem",
      '[data-size="sm"]': "1.375rem",
      '[data-size="lg"]': "1.75rem",
      '[data-size="xl"]': "2rem",
    },
    "--alert-padding": {
      default: `${tokens["--osechi-spacing-sm"]} ${tokens["--osechi-spacing-md"]}`,
      '[data-size="xs"]': "0.5rem 0.625rem",
      '[data-size="sm"]': "0.625rem 0.75rem",
      '[data-size="lg"]': "1rem 1.25rem",
      '[data-size="xl"]': "1.25rem 1.5rem",
    },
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
    padding: "var(--alert-padding)",
    position: "relative",
  },
  wrapper: {
    display: "flex",
    gap: "var(--alert-gap)",
  },
  icon: {
    alignItems: "center",
    display: "flex",
    flexShrink: 0,
    fontSize: "calc(var(--alert-icon-size) * 2 / 3)",
    height: "var(--alert-icon-size)",
    justifyContent: "center",
    lineHeight: 1,
    userSelect: "none",
    width: "var(--alert-icon-size)",
  },
  body: {
    display: "flex",
    flexBasis: 0,
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
  title: {
    fontSize: "var(--alert-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: "calc(var(--alert-fz) * 12 / 7)",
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
    fontSize: "var(--alert-fz)",
    lineHeight: "calc(var(--alert-fz) * 10 / 7)",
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

type AlertSize = "xs" | "sm" | "md" | "lg" | "xl" | (string & {});

export type AlertProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<(typeof variantsOfAlert)[number]> & {
    /** Names the root. The ids of the title and the message follow it, `<id>-title` and `<id>-body`. */
    id?: string;
    radius?: VariableProp<typeof alertVariables, "alert-radius">;
    /** The padding, the gaps, and the size of the text, the icon and the close button. An icon sized in `em` follows it. `md` unless given. Another name only becomes `data-size`, for your own CSS, and a length is not taken. */
    size?: AlertSize;
    /** The heading of the alert, and its accessible name. It is not written as the `title` attribute. A theme's `defaultProps` and `withProps` take it only as text or `false`. */
    title?: JSX.Element;
    /** Hidden from assistive technology, so say what it means in the title or the message. */
    icon?: JSX.Element;
    /** The message, and the accessible description of the alert. */
    children?: JSX.Element;
    /** Shows a close button. The alert stays on the page until the app removes it in `onClose`. */
    withCloseButton?: boolean;
    /** Called when the user presses the close button. */
    onClose?: () => void;
    /** The accessible name of the close button, unless `closeButtonProps` gives an `aria-label`. Not given or blank, it is the `aria-label` the theme gives `CloseButton`, or `Close`. */
    closeButtonLabel?: string;
    /** The props of the close button, a `CloseButton`, over what the alert gives it. Its `onClick` is called before `onClose`. */
    closeButtonProps?: CloseButtonProps;
  }
>;

const unlistedVariant = "light";
const defaults = defaultsOf<AlertProps>(alertVariables)({
  variant: unlistedVariant,
  withCloseButton: false,
});

const rootVariables = rootVariablesOf(alertVariables, defaults, {
  variables: { "alert-radius": "radius" },
  color: {
    variants: variantsOfAlert,
    default: unlistedVariant,
    paints: {
      "--alert-bg": (variant) =>
        variant === "default" || variant === "light" ? "--osechi-color-surface" : "background",
      "--alert-color": "color",
      "--alert-bd": "line",
    },
  } satisfies ColorOption,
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
  const closeButtonProps = createMemo(() => props.closeButtonProps, { lazy: true });
  const { root, part } = createParts(alertVariables, styles, props, {
    keep: [
      "children",
      "closeButtonLabel",
      "closeButtonProps",
      "icon",
      "id",
      "onClose",
      "size",
      "title",
      "withCloseButton",
    ],
    drawnByComponents: ["closeButton"],
    ...rootVariables,
    mod: () => sizeMod(props.size),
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
        "aria-label":
          [
            givenUnder(closeButtonProps(), "aria-label"),
            props.closeButtonLabel,
            labelFromTheme(theme(), "CloseButton"),
          ].find(isLabel) ?? "Close",
      }),
    },
  });
  return (
    <div {...root}>
      <div {...part("wrapper")}>
        <Show when={rendersSomething(icon())}>
          <div aria-hidden="true" {...part("icon")}>
            {icon()}
          </div>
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
            unstyled={props.unstyled}
            size={props.unstyled ? undefined : "var(--alert-close-size)"}
            variant="transparent"
            {...part("closeButton", () => closeButtonProps())}
            onClick={(event) => {
              callHandler(closeButtonProps()?.onClick, event);
              props.onClose?.();
            }}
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
Alert.varsResolver = varsResolverOf(alertVariables, defaults, rootVariables);
Alert.extend = extend<AlertProps>;
Alert.withProps = withProps(Alert);
