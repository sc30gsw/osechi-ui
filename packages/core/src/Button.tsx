import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, createMemo, createSignal, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import {
  buttonAttributes,
  buttonType,
  createButtonBehaviour,
  disabledMark,
  givenDataDisabled,
} from "#/src/button-behaviour.ts";
import { type ButtonSize, buttonSizeLengths } from "#/src/button-size.ts";
import {
  buttonFocusAttributes,
  type ButtonLoadingPhase,
  isLoaderMounted,
  nextLoadingPhase,
} from "#/src/button-states.ts";
import { buttonVariables } from "#/src/Button.variables.ts";
import { ButtonGroup } from "#/src/ButtonGroup.tsx";
import { ButtonGroupSection } from "#/src/ButtonGroupSection.tsx";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { hasVariant } from "#/src/has-variant.ts";
import { Loader, type LoaderProps } from "#/src/Loader.tsx";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { TransitionWithoutThemeDefaults, TransitionSpan } from "#/src/transition.tsx";
import { variantBorder } from "#/src/variant-border.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const styles = stylex.create({
  root: {
    "--button-bd": {
      default: null,
      "[data-has-variant]": variantBorder.whole,
    },
    "--button-bg": {
      default: null,
      "[data-has-variant]": variantColors.background,
    },
    "--button-color": variantColors.color,
    "--button-fz": tokens["--osechi-font-size-sm"],
    "--button-height": tokens["--osechi-control-height-sm"],
    "--button-hover": {
      default: null,
      "[data-has-variant]": variantColors.hover,
    },
    "--button-hover-color": {
      default: null,
      "[data-has-variant]": variantColors.color,
    },
    "--button-padding-x": tokens["--osechi-control-padding-sm"],
    alignItems: "center",
    backgroundColor: {
      default: "var(--button-bg, var(--osechic-variant-background))",
      ":hover": "var(--button-hover, var(--osechic-variant-hover))",
    },
    backgroundImage: variantColors.image,
    "border-block": `var(--button-bd, ${variantBorder.whole})`,
    "border-inline": `var(--button-bd, ${variantBorder.whole})`,
    borderRadius: `var(--button-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    boxSizing: "border-box",
    color: {
      default: "var(--button-color, var(--osechic-variant-color))",
      ":hover": "var(--button-hover-color, var(--button-color, var(--osechic-variant-color)))",
    },
    cursor: {
      default: "pointer",
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
    },
    display: {
      default: "inline-flex",
      "[data-block]": "flex",
    },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--button-fz)",
    fontWeight: 500,
    height: "var(--button-height)",
    justifyContent: "center",
    minHeight: {
      default: targetSize.minimum,
      '[data-size="compact-xs"]': "auto",
      '[data-size="compact-sm"]': "auto",
      '[data-size="compact-md"]': "auto",
      '[data-size="compact-lg"]': "auto",
      '[data-size="compact-xl"]': "auto",
    },
    minWidth: targetSize.minimum,
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
      '[data-variant="transparent"]:hover': "0.7",
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInline: "var(--button-padding-x)",
    pointerEvents: {
      default: null,
      ":disabled": "none",
      "[data-loading]": "none",
    },
    position: "relative",
    textDecorationLine: "none",
    transform: {
      default: null,
      ":active": "scale(0.97)",
      '[data-size="xs"]:active': "scale(0.98)",
      '[data-size="md"]:active': "scale(0.96)",
    },
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color, box-shadow",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}, ${tokens["--osechi-ease-out"]}`,
    width: {
      default: null,
      "[data-block]": "100%",
    },
  },
  inner: {
    alignItems: "center",
    display: "inline-flex",
    gap: tokens["--osechi-spacing-xs"],
    height: "100%",
    justifyContent: "var(--button-justify, center)",
    overflow: "visible",
    width: "100%",
  },
  label: {
    alignItems: "center",
    display: "inline-flex",
    height: "100%",
    opacity: {
      default: 1,
      "[data-loading]": 0,
    },
    overflow: "hidden",
    whiteSpace: "nowrap",
  },
  loader: {
    alignItems: "center",
    display: "inline-flex",
    inset: 0,
    justifyContent: "center",
    pointerEvents: "none",
    position: "absolute",
  },
  section: {
    alignItems: "center",
    display: "inline-flex",
    flexShrink: 0,
  },
});

const variantsOfButton = [
  "default",
  "filled",
  "light",
  "outline",
  "subtle",
  "transparent",
  "white",
  "gradient",
] as const;

export type ButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  ColorProps<(typeof variantsOfButton)[number]> & {
    /** A key of the `control-height` scale or a `compact-*` key sets its height, padding and font size; a number of pixels or any CSS length sets all three to that length. */
    size?: VariableProp<typeof buttonVariables, "button-height", ButtonSize>;
    radius?: VariableProp<typeof buttonVariables, "button-radius">;
    justify?: JSX.CSSProperties["justify-content"];
    fullWidth?: boolean;
    leftSection?: JSX.Element;
    rightSection?: JSX.Element;
    disabled?: boolean;
    loading?: boolean;
    loaderProps?: LoaderProps;
    children?: JSX.Element;
  }
>;

const unlistedVariant = "filled";
const defaults = defaultsOf<ButtonProps>(buttonVariables)({
  component: "button",
  variant: unlistedVariant,
});

export function Button<T extends ValidComponent = "button">(props: ButtonProps<T>): JSX.Element;
export function Button(props: ButtonProps): JSX.Element;
export function Button(rawProps: ButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const isPainted = hasVariant(buttonVariables, rawProps);
  const left = children(() => props.leftSection);
  const right = children(() => props.rightSection);
  const hasLeftSection = () => rendersSomething(left());
  const hasRightSection = () => rendersSomething(right());
  const interaction = createMemo(() => ({
    disabled: Boolean(props.disabled),
    dataDisabled: givenDataDisabled(props) !== undefined,
    loading: Boolean(props.loading),
  }));
  const focusAttrs = createMemo(() => buttonFocusAttributes(interaction()));
  const [loadingPhase, setLoadingPhase] = createSignal<ButtonLoadingPhase>((prev) =>
    prev === undefined
      ? props.loading
        ? "loading"
        : "idle"
      : nextLoadingPhase(prev, Boolean(props.loading), false),
  );
  const isTransitioning = () => loadingPhase() === "entering" || loadingPhase() === "leaving";
  const loaderVisible = createMemo(() => isLoaderMounted(loadingPhase()));
  const isUnstyled = () => "unstyled" in props && Boolean(props.unstyled);
  const { behaviour, owns, root: rootSlot } = createButtonBehaviour(props, interaction);
  const { root, part } = behaviour.bind(
    createParts(buttonVariables, styles, props, {
      owns,
      keep: [
        "size",
        "disabled",
        "fullWidth",
        "leftSection",
        "rightSection",
        "loading",
        "loaderProps",
        "children",
      ],
      variables: {
        "button-fz": () => buttonSizeLengths(props.size).fontSize,
        "button-height": () => buttonSizeLengths(props.size).height,
        "button-justify": "justify",
        "button-padding-x": () => buttonSizeLengths(props.size).paddingX,
        "button-radius": "radius",
      },
      mod: () => [
        sizeMod(props.size),
        {
          block: Boolean(props.fullWidth),
          "with-left-section": hasLeftSection(),
          "with-right-section": hasRightSection(),
          disabled: focusAttrs().dataDisabled && disabledMark(props),
          loading: focusAttrs().dataLoading,
          "has-variant": isPainted(),
        },
      ],
      color: { variants: variantsOfButton, default: unlistedVariant } satisfies ColorOption,
    }),
    { root: rootSlot },
  );
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root} {...buttonAttributes(props, buttonType(props), focusAttrs())}>
      <TransitionWithoutThemeDefaults
        mounted={Boolean(props.loading)}
        transition="slide-down"
        duration={150}
        onEntered={() => setLoadingPhase((phase) => nextLoadingPhase(phase, true, true))}
        onExited={() => setLoadingPhase((phase) => nextLoadingPhase(phase, false, true))}
      >
        {(transitionStyle) => (
          <Show when={loaderVisible()}>
            <span {...part("loader")} aria-hidden="true">
              <TransitionSpan transitionStyle={isTransitioning() ? transitionStyle() : undefined}>
                <Loader
                  aria-hidden="true"
                  color="var(--button-color)"
                  size="calc(var(--button-height) / 1.8)"
                  unstyled={isUnstyled()}
                  {...(props.loaderProps as Record<string, unknown> | undefined)}
                />
              </TransitionSpan>
            </span>
          </Show>
        )}
      </TransitionWithoutThemeDefaults>
      <span {...part("inner")}>
        <Show when={hasLeftSection()}>
          <span {...part("section")} data-position="left">
            {left()}
          </span>
        </Show>
        <span {...part("label")} data-loading={focusAttrs().dataLoading ? "" : undefined}>
          {props.children}
        </span>
        <Show when={hasRightSection()}>
          <span {...part("section")} data-position="right">
            {right()}
          </span>
        </Show>
      </span>
    </Root>
  );
}

Button.classes = {
  root: stableClass("Button", "root"),
  inner: stableClass("Button", "inner"),
  label: stableClass("Button", "label"),
  loader: stableClass("Button", "loader"),
  section: stableClass("Button", "section"),
};
Button.Group = ButtonGroup;
Button.GroupSection = ButtonGroupSection;
Button.extend = extend<ButtonProps>;
const generic: <T extends ValidComponent = "button">(props: ButtonProps<T>) => JSX.Element = Button;
Button.withProps = withProps(generic);
