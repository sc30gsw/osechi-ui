import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import {
  buttonAttributes,
  buttonType,
  createButtonBehaviour,
  disabledMark,
  isNativeButton,
} from "#/src/button-behaviour.ts";
import { CloseGlyph } from "#/src/close-icon.tsx";
import { closeButtonVariables } from "#/src/CloseButton.variables.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { isNamedSize } from "#/src/named-size.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { raised } from "#/src/raised.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import type { ScaleValue, VariableProp } from "#/src/style-props.ts";
import { finger, targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const sharesOfTheButton = (iconSize: string | number | null | undefined) =>
  typeof iconSize === "string" && iconSize.includes("%")
    ? `calc(${iconSize.replace(/([\d.]+)%/g, "(var(--cb-size) * $1 / 100)")})`
    : iconSize;

const withText = ":has(> :nth-child(2))";
const subtleWithText = `[data-variant="subtle"]${withText}`;

const styles = stylex.create({
  root: {
    "--cb-icon-length": "var(--cb-icon-size, calc(var(--cb-size) * 0.7))",
    "--cb-size": {
      default: "1.75rem",
      '[data-size="xs"]': "1.125rem",
      '[data-size="sm"]': "1.375rem",
      '[data-size="md"]': "1.75rem",
      '[data-size="lg"]': "2.125rem",
      '[data-size="xl"]': "2.75rem",
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      '[data-variant="subtle"]': tokens["--osechi-color-raised"],
      '[data-variant="subtle"]:hover:not(:disabled, [data-disabled])': {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-raised-hover"],
      },
      '[data-variant="subtle"]:active:not(:disabled, [data-disabled])':
        tokens["--osechi-color-raised-hover"],
    },
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    boxShadow: {
      default: null,
      '[data-variant="subtle"]': raised.shadow,
    },
    borderRadius: `var(--cb-radius, var(${defaultRadius.property}, 9999px))`,
    color: {
      default: tokens["--osechi-color-text"],
      '[data-variant="subtle"]': tokens["--osechi-color-muted"],
      [subtleWithText]: tokens["--osechi-color-text"],
    },
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
    },
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-md"],
    height: "var(--cb-size)",
    flexShrink: { default: null, [withText]: 0 },
    justifyContent: "center",
    lineHeight: 1,
    minHeight: "var(--cb-size)",
    minWidth: "var(--cb-size)",
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInline: { default: 0, [withText]: "0.5em" },
    position: "relative",
    textDecoration: "none",
    touchAction: "manipulation",
    transitionDuration: `${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-normal"]}`,
    transitionProperty: {
      default: "background-color, transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-out"]}, cubic-bezier(0.165, 0.84, 0.44, 1)`,
    userSelect: "none",
    width: { default: "var(--cb-size)", [withText]: "auto" },
    transform: {
      default: null,
      ":active:not(:disabled, [data-disabled])": shrinks.to93,
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    "::after": {
      content: '""',
      inset: {
        default: `calc((${targetSize.minimum} - var(--cb-size)) / -2)`,
        [finger.media]: `min(0px, calc((${targetSize.finger} - var(--cb-size)) / -2))`,
      },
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

const rootVariables = rootVariablesOf(closeButtonVariables, defaults, {
  variables: {
    "cb-icon-size": (props) => sharesOfTheButton(props.iconSize),
    "cb-radius": "radius",
    "cb-size": (props) => (isNamedSize(props.size) ? undefined : props.size),
  },
});

export function CloseButton<T extends ValidComponent = "button">(
  props: CloseButtonProps<T>,
): JSX.Element;
export function CloseButton(props: CloseButtonProps): JSX.Element;
export function CloseButton(rawProps: CloseButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const customIcon = children(() => props.icon);
  const content = children(() => props.children);
  const {
    behaviour,
    owns,
    root: rootSlot,
  } = createButtonBehaviour(props, () => ({
    disabled: Boolean(props.disabled),
    loading: false,
  }));
  const { root } = behaviour.bind(
    createParts(closeButtonVariables, styles, props, {
      owns,
      keep: ["variant", "size", "icon", "iconSize", "disabled", "children"],
      ...rootVariables,
      mod: () => [
        sizeMod(props.size),
        {
          variant: props.variant,
          disabled: disabledMark(props),
        },
      ],
      isPressable: () => !disabledMark(props),
    }),
    { root: rootSlot },
  );
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root
      {...root}
      {...buttonAttributes(
        props,
        buttonType(props),
        isNativeButton(props) ? { disabled: props.disabled } : { ariaDisabled: props.disabled },
      )}
    >
      <Show
        when={rendersSomething(customIcon())}
        fallback={
          <CloseGlyph
            font-size="var(--cb-icon-length, var(--cb-icon-size))"
            overflow="visible"
            width="1em"
            height="1em"
          />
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
CloseButton.varsResolver = varsResolverOf(closeButtonVariables, defaults, rootVariables);
CloseButton.extend = extend<CloseButtonProps>;
const generic: <T extends ValidComponent = "button">(props: CloseButtonProps<T>) => JSX.Element =
  CloseButton;
CloseButton.withProps = withProps(generic);
