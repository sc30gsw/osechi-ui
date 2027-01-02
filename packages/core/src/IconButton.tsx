import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { buttonLook } from "#/src/button-look.ts";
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
import { hasVariant } from "#/src/has-variant.ts";
import { iconButtonVariables } from "#/src/IconButton.variables.ts";
import { IconButtonGroup } from "#/src/IconButtonGroup.tsx";
import { IconButtonGroupSection } from "#/src/IconButtonGroupSection.tsx";
import type { LoaderProps } from "#/src/Loader.tsx";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { shrinks } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantBorder } from "#/src/variant-border.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const own = stylex.create({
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
    backgroundColor: {
      default: "var(--ai-bg, var(--osechic-variant-background))",
      ":hover:not(:disabled, [data-disabled])": {
        default: null,
        "@media (hover: hover)": "var(--ai-hover, var(--osechic-variant-hover))",
      },
      ":active:not(:disabled, [data-disabled])": "var(--ai-hover, var(--osechic-variant-hover))",
    },
    "border-block": `var(--ai-bd, ${variantBorder.inIconGroup})`,
    "border-inline": `var(--ai-bd, ${variantBorder.inIconGroup})`,
    borderRadius: `var(--ai-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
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
    display: "inline-flex",
    fontSize: tokens["--osechi-font-size-sm"],
    height: "var(--ai-size)",
    lineHeight: 1,
    minHeight: `max(${targetSize.minimum}, var(--ai-size))`,
    minWidth: `max(${targetSize.minimum}, var(--ai-size))`,
    padding: 0,
    transform: {
      default: null,
      ":active:not(:disabled, [data-disabled])": shrinks.to97,
      ':is([data-size="xs"], [data-size="input-xs"]):active:not(:disabled, [data-disabled])':
        shrinks.to98,
      ':is([data-size="md"], [data-size="input-md"]):active:not(:disabled, [data-disabled])':
        shrinks.to96,
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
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
  loader: {},
});

const styles = withSharedLook(buttonLook, own);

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

const rootVariables = rootVariablesOf(iconButtonVariables, defaults, {
  variables: {
    "ai-radius": "radius",
    "ai-size": (props) => iconButtonSizeLengths(props.size).height,
  },
  color: {
    variants: variantsOfButton,
    default: unlistedVariant,
    paints: {
      "--ai-bg": "background",
      "--ai-hover": "hover",
      "--ai-color": "color",
      "--ai-hover-color": "color",
      "--ai-bd": "line as wide as --ai-border-width",
    },
    paintsWhenGiven: true,
  } satisfies ColorOption,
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
      ...rootVariables,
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
    }),
    { root: rootSlot },
  );
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root} {...buttonAttributes(props, buttonType(props), focusAttrs())}>
      <ButtonLoading
        loading={Boolean(props.loading)}
        color="var(--ai-color)"
        size="calc(var(--ai-size) * 0.55)"
        unstyled={isUnstyled()}
        loaderProps={props.loaderProps}
      >
        {(loader) => (
          <span {...part("loader")} aria-hidden="true">
            {loader()}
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
IconButton.varsResolver = varsResolverOf(iconButtonVariables, defaults, rootVariables);
IconButton.extend = extend<IconButtonProps>;
const generic: <T extends ValidComponent = "button">(props: IconButtonProps<T>) => JSX.Element =
  IconButton;
IconButton.withProps = withProps(generic);
