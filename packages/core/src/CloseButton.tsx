import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { closeButtonVariables } from "#/src/CloseButton.variables.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { ScaleValue, VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const namedCloseButtonSizes = new Set(["xs", "sm", "md", "lg", "xl"]);

const isNamedCloseButtonSize = (value: unknown): boolean =>
  typeof value === "string" && namedCloseButtonSizes.has(value);

const styles = stylex.create({
  root: {
    "--cb-size": {
      default: "1.75rem",
      '[data-size="xs"]': "1.125rem",
      '[data-size="sm"]': "1.375rem",
      '[data-size="md"]': "1.75rem",
      '[data-size="lg"]': "2.125rem",
      '[data-size="xl"]': "2.75rem",
    },
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      '[data-variant="subtle"]:hover': tokens["--osechi-color-surface"],
    },
    borderStyle: "none",
    borderWidth: 0,
    borderRadius: `var(--cb-radius, var(${defaultRadius.property}, 9999px))`,
    color: tokens["--osechi-color-text"],
    cursor: {
      default: "pointer",
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
    },
    display: "inline-flex",
    fontFamily: "inherit",
    fontSize: "var(--cb-icon-size, calc(var(--cb-size) * 0.7))",
    height: "var(--cb-size)",
    justifyContent: "center",
    lineHeight: 1,
    minHeight: "var(--cb-size)",
    minWidth: "var(--cb-size)",
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: primaryColors["6"],
    outlineOffset: "0.125rem",
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: statuses.focusRingWidth,
    padding: 0,
    pointerEvents: {
      default: null,
      ":disabled": "none",
    },
    position: "relative",
    textDecoration: "none",
    touchAction: "manipulation",
    transitionDuration: `${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "background-color, transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-out"]}, ${tokens["--osechi-ease-smooth"]}`,
    userSelect: "none",
    width: "var(--cb-size)",
    transform: {
      default: null,
      ":active": "scale(0.95)",
    },
    "::after": {
      content: '""',
      inset: `calc((${targetSize.minimum} - var(--cb-size)) / -2)`,
      position: "absolute",
    },
  },
});

type CloseButtonVariant = "subtle" | "transparent";

export type CloseButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  {
    variant?: CloseButtonVariant;
    size?: VariableProp<typeof closeButtonVariables, "cb-size", ScaleValue<"control-height">>;
    radius?: VariableProp<typeof closeButtonVariables, "cb-radius">;
    iconSize?: VariableProp<typeof closeButtonVariables, "cb-icon-size">;
    icon?: JSX.Element;
    disabled?: boolean;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<CloseButtonProps>(closeButtonVariables)({
  component: "button",
  variant: "subtle",
  size: "md",
});

function callHandler(handler: unknown, event: MouseEvent): void {
  if (typeof handler === "function") {
    (handler as (event: MouseEvent) => void)(event);
    return;
  }
  if (Array.isArray(handler) && typeof handler[0] === "function") {
    (handler[0] as (data: unknown, event: MouseEvent) => void)(handler[1], event);
  }
}

export function CloseButton<T extends ValidComponent = "button">(
  props: CloseButtonProps<T>,
): JSX.Element;
export function CloseButton(props: CloseButtonProps): JSX.Element;
export function CloseButton<T extends ValidComponent = "button">(rawProps: CloseButtonProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const customIcon = children(() => props.icon);
  const content = children(() => props.children);
  const { root } = createParts(closeButtonVariables, styles, props, {
    keep: ["variant", "size", "icon", "disabled", "children"],
    variables: {
      "cb-icon-size": "iconSize",
      "cb-radius": "radius",
      "cb-size": () => (isNamedCloseButtonSize(props.size) ? undefined : props.size),
    },
    mod: () => [
      sizeMod(props.size),
      {
        variant: props.variant,
        disabled: Boolean(props.disabled),
      },
    ],
  });
  const isNativeButton = () => props.renderRoot === undefined && props.component === "button";
  const handleClick = (event: MouseEvent) => {
    if (props.disabled) {
      event.preventDefault();
      return;
    }
    callHandler("onClick" in root ? root.onClick : undefined, event);
  };
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root
      {...root}
      {...(isNativeButton() && !("type" in root && root.type !== undefined)
        ? { type: "button" }
        : {})}
      {...(props.disabled
        ? isNativeButton()
          ? { disabled: true }
          : { "aria-disabled": "true" }
        : {})}
      onClick={handleClick}
    >
      <Show
        when={rendersSomething(customIcon())}
        fallback={
          <svg
            viewBox="0 0 15 15"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            aria-hidden="true"
          >
            <path
              d="M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z"
              fill="currentColor"
              fill-rule="evenodd"
              clip-rule="evenodd"
            />
          </svg>
        }
      >
        <span>{customIcon()}</span>
      </Show>
      <Show when={rendersSomething(content())}>
        <span>{content()}</span>
      </Show>
    </Root>
  );
}

CloseButton.classes = { root: stableClass("CloseButton", "root") };
CloseButton.extend = extend<CloseButtonProps>;
const generic: <T extends ValidComponent = "button">(props: CloseButtonProps<T>) => JSX.Element =
  CloseButton;
CloseButton.withProps = withProps(generic);
