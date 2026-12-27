import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import {
  buttonAttributes,
  buttonType,
  createLoadingButtonBehaviour,
  disabledMark,
} from "#/src/button-behaviour.ts";
import { ButtonLoading } from "#/src/button-loading.tsx";
import { type IconButtonSize, iconButtonSizeLengths } from "#/src/button-size.ts";
import { variantsOfButton } from "#/src/button-variants.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { hasVariant } from "#/src/has-variant.ts";
import { iconButtonVariables } from "#/src/IconButton.variables.ts";
import { IconButtonGroup } from "#/src/IconButtonGroup.tsx";
import { IconButtonGroupSection } from "#/src/IconButtonGroupSection.tsx";
import { Loader, type LoaderProps } from "#/src/Loader.tsx";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { raised } from "#/src/raised.stylex.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { TransitionSpan } from "#/src/transition.tsx";
import { variantBorder } from "#/src/variant-border.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const styles = stylex.create({
  root: {
    "--ai-bd": {
      default: null,
      "[data-has-variant]": variantBorder.inIconGroup,
    },
    "--ai-bg": {
      default: null,
      "[data-has-variant]": variantColors.background,
    },
    "--ai-color": variantColors.color,
    "--ai-hover": {
      default: null,
      "[data-has-variant]": variantColors.hover,
    },
    "--ai-hover-color": {
      default: null,
      "[data-has-variant]": variantColors.color,
    },
    "--ai-size": tokens["--osechi-control-height-sm"],
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    backgroundColor: {
      default: "var(--ai-bg, var(--osechic-variant-background))",
      ":hover:not(:disabled, [data-disabled])": {
        default: null,
        "@media (hover: hover)": "var(--ai-hover, var(--osechic-variant-hover))",
      },
      ":active:not(:disabled, [data-disabled])": "var(--ai-hover, var(--osechic-variant-hover))",
    },
    backgroundImage: variantColors.image,
    "border-block": `var(--ai-bd, ${variantBorder.inIconGroup})`,
    "border-inline": `var(--ai-bd, ${variantBorder.inIconGroup})`,
    borderRadius: `var(--ai-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    "--joined-shadow": {
      default: null,
      '[data-variant="default"]': raised.shadow,
    },
    boxShadow: {
      default: null,
      '[data-variant="default"]': raised.shadow,
    },
    boxSizing: "border-box",
    color: {
      default: "var(--ai-color, var(--osechic-variant-color))",
      ":hover:not(:disabled, [data-disabled])": {
        default: null,
        "@media (hover: hover)":
          "var(--ai-hover-color, var(--ai-color, var(--osechic-variant-color)))",
      },
      ":active:not(:disabled, [data-disabled])":
        "var(--ai-hover-color, var(--ai-color, var(--osechic-variant-color)))",
    },
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
    },
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    height: "var(--ai-size)",
    justifyContent: "center",
    lineHeight: 1,
    minHeight: `max(${targetSize.minimum}, var(--ai-size))`,
    minWidth: `max(${targetSize.minimum}, var(--ai-size))`,
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
      '[data-variant="transparent"]:hover:not(:disabled, [data-disabled])': {
        default: null,
        "@media (hover: hover)": "0.7",
      },
      '[data-variant="transparent"]:active:not(:disabled, [data-disabled])': "0.7",
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    padding: 0,
    pointerEvents: {
      default: null,
      "[data-loading]": "none",
    },
    position: "relative",
    textDecorationLine: "none",
    transform: {
      default: null,
      ":active:not(:disabled, [data-disabled])": "scale(0.97)",
      ':is([data-size="xs"], [data-size="input-xs"]):active:not(:disabled, [data-disabled])':
        "scale(0.98)",
      ':is([data-size="md"], [data-size="input-md"]):active:not(:disabled, [data-disabled])':
        "scale(0.96)",
    },
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color, box-shadow",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}, ${tokens["--osechi-ease-out"]}`,
    userSelect: "none",
    width: "var(--ai-size)",
  },
  icon: {
    alignItems: "center",
    display: "flex",
    height: "100%",
    justifyContent: "center",
    opacity: {
      default: 1,
      "[data-loading]": 0,
    },
    transitionDuration: "150ms",
    transitionProperty: {
      default: "opacity",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    width: "100%",
  },
  loader: {
    alignItems: "center",
    display: "inline-flex",
    inset: 0,
    justifyContent: "center",
    pointerEvents: "none",
    position: "absolute",
  },
});

export type IconButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  ColorProps<(typeof variantsOfButton)[number]> & {
    /** The width and the height. A key of the `control-height` scale is as high as a `Button` of that size, and an `input-*` key as high as an `Input` of that size. A number is a number of pixels, and one below 24 gives 24. */
    size?: VariableProp<typeof iconButtonVariables, "ai-size", IconButtonSize>;
    radius?: VariableProp<typeof iconButtonVariables, "ai-radius">;
    disabled?: boolean;
    loading?: boolean;
    loaderProps?: LoaderProps;
    /** The icon. An icon has no text, so name the button with `aria-label`. */
    children?: JSX.Element;
  }
>;

const unlistedVariant = "filled";
const defaults = defaultsOf<IconButtonProps>(iconButtonVariables)({
  component: "button",
  variant: unlistedVariant,
});

export function IconButton<T extends ValidComponent = "button">(
  props: IconButtonProps<T>,
): JSX.Element;
export function IconButton(props: IconButtonProps): JSX.Element;
export function IconButton(rawProps: IconButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const isPainted = hasVariant(iconButtonVariables, rawProps);
  const isUnstyled = () => "unstyled" in props && Boolean(props.unstyled);
  const { behaviour, owns, focusAttrs, root: rootSlot } = createLoadingButtonBehaviour(props);
  const { root, part } = behaviour.bind(
    createParts(iconButtonVariables, styles, props, {
      owns,
      keep: ["size", "disabled", "loading", "loaderProps", "children"],
      variables: {
        "ai-radius": "radius",
        "ai-size": () => iconButtonSizeLengths(props.size).height,
      },
      mod: () => [
        sizeMod(props.size),
        {
          disabled: focusAttrs().dataDisabled && disabledMark(props),
          loading: focusAttrs().dataLoading,
          "has-variant": isPainted(),
          joins: true,
        },
      ],
      isPressable: () => !disabledMark(props) && !props.loading,
      color: { variants: variantsOfButton, default: unlistedVariant } satisfies ColorOption,
    }),
    { root: rootSlot },
  );
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root} {...buttonAttributes(props, buttonType(props), focusAttrs())}>
      <ButtonLoading loading={Boolean(props.loading)}>
        {(motion) => (
          <span {...part("loader")} aria-hidden="true">
            <TransitionSpan transitionStyle={motion()}>
              <Loader
                aria-hidden="true"
                color="var(--ai-color)"
                size="calc(var(--ai-size) * 0.55)"
                unstyled={isUnstyled()}
                {...(props.loaderProps as Record<string, unknown> | undefined)}
              />
            </TransitionSpan>
          </span>
        )}
      </ButtonLoading>
      <span {...part("icon")} data-loading={focusAttrs().dataLoading ? "" : undefined}>
        {props.children}
      </span>
    </Root>
  );
}

IconButton.classes = {
  root: stableClass("IconButton", "root"),
  icon: stableClass("IconButton", "icon"),
  loader: stableClass("IconButton", "loader"),
};
IconButton.Group = IconButtonGroup;
IconButton.GroupSection = IconButtonGroupSection;
IconButton.extend = extend<IconButtonProps>;
const generic: <T extends ValidComponent = "button">(props: IconButtonProps<T>) => JSX.Element =
  IconButton;
IconButton.withProps = withProps(generic);
