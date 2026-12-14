import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, createMemo, createSignal, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import {
  buttonFocusAttributes,
  type ButtonLoadingPhase,
  decideButtonClick,
  isLoaderMounted,
  nextLoadingPhase,
} from "#/src/button-states.ts";
import { buttonVariables } from "#/src/Button.variables.ts";
import { ButtonGroup } from "#/src/ButtonGroup.tsx";
import { ButtonGroupSection } from "#/src/ButtonGroupSection.tsx";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { button, createBehaviour } from "#/src/headless.ts";
import { Loader, type LoaderProps } from "#/src/Loader.tsx";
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
import { Transition, TransitionSpan } from "#/src/transition.tsx";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const styles = stylex.create({
  root: {
    "--button-bd": {
      default: null,
      "[data-has-variant]": `var(--button-border-width, 0.0625rem) solid ${variantColors.border}`,
    },
    "--button-bg": {
      default: null,
      "[data-has-variant]": variantColors.background,
    },
    "--button-color": variantColors.color,
    "--button-fz": {
      default: tokens["--osechi-font-size-sm"],
      '[data-size="xs"]': tokens["--osechi-font-size-sm"],
      '[data-size="compact-xs"]': tokens["--osechi-font-size-sm"],
      '[data-size="compact-sm"]': tokens["--osechi-font-size-sm"],
      '[data-size="compact-md"]': tokens["--osechi-font-size-md"],
      '[data-size="compact-lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="compact-xl"]': tokens["--osechi-font-size-xl"],
    },
    "--button-height": {
      default: tokens["--osechi-control-height-sm"],
      '[data-size="compact-xs"]': "1.75rem",
      '[data-size="compact-sm"]': "2rem",
      '[data-size="compact-md"]': "2.25rem",
      '[data-size="compact-lg"]': "2.5rem",
      '[data-size="compact-xl"]': "3rem",
    },
    "--button-hover": {
      default: null,
      "[data-has-variant]": variantColors.hover,
    },
    "--button-hover-color": {
      default: null,
      "[data-has-variant]": variantColors.color,
    },
    "--button-padding-x": {
      default: tokens["--osechi-control-padding-sm"],
      '[data-size="compact-xs"]': "0.4375rem",
      '[data-size="compact-sm"]': "0.5rem",
      '[data-size="compact-md"]': "0.625rem",
      '[data-size="compact-lg"]': "0.75rem",
      '[data-size="compact-xl"]': "0.875rem",
    },
    alignItems: "center",
    backgroundColor: {
      default: "var(--button-bg, var(--osechic-variant-background))",
      ":hover": "var(--button-hover, var(--osechic-variant-hover))",
    },
    backgroundImage: variantColors.image,
    borderColor: variantColors.border,
    borderRadius: `var(--button-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    borderStyle: "solid",
    borderWidth: "var(--button-border-width, 0.0625rem)",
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
    outlineColor: primaryColors["6"],
    outlineOffset: "0.125rem",
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: statuses.focusRingWidth,
    paddingInline: "var(--button-padding-x)",
    pointerEvents: {
      default: null,
      ":disabled": "none",
      "[data-loading]": "none",
    },
    position: "relative",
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

type CompactSize = `compact-${"xs" | "sm" | "md" | "lg" | "xl"}`;

export type ButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  ColorProps<(typeof variantsOfButton)[number]> & {
    /** A key of the `control-height` scale or a `compact-*` key sets its height, padding and font size; a number of pixels or any CSS length sets all three to that length. */
    size?: VariableProp<
      typeof buttonVariables,
      "button-height",
      ScaleValue<"control-height"> | CompactSize
    >;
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
  autoContrast: true,
});

function isCompactSize(size: unknown): size is CompactSize {
  return (
    size === "compact-xs" ||
    size === "compact-sm" ||
    size === "compact-md" ||
    size === "compact-lg" ||
    size === "compact-xl"
  );
}

function invokeClick(
  handler: JSX.EventHandlerUnion<HTMLButtonElement, MouseEvent> | undefined,
  event: MouseEvent & { currentTarget: HTMLButtonElement; target: Element },
): void {
  if (typeof handler === "function") {
    handler(event);
  } else if (Array.isArray(handler)) {
    handler[0](handler[1], event);
  }
}

function isPresentAttribute(value: unknown): boolean {
  return value !== undefined && value !== false && value !== null;
}

export function Button<T extends ValidComponent = "button">(props: ButtonProps<T>): JSX.Element;
export function Button(props: ButtonProps): JSX.Element;
export function Button(rawProps: ButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const left = children(() => props.leftSection);
  const right = children(() => props.rightSection);
  const hasLeftSection = () => rendersSomething(left());
  const hasRightSection = () => rendersSomething(right());
  const interaction = createMemo(() => ({
    disabled: Boolean(props.disabled),
    dataDisabled: "data-disabled" in props && isPresentAttribute(props["data-disabled"]),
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
  const hasExplicitVariantOrColor = () =>
    rawProps.color !== undefined || rawProps.variant !== undefined;
  const isUnstyled = () => "unstyled" in props && Boolean(props.unstyled);
  const isNativeButton = () => props.renderRoot === undefined && props.component === "button";
  const behaviour = createBehaviour(
    button,
    () => ({
      disabled: interaction().disabled || interaction().loading,
      focusableWhenDisabled: interaction().loading && !interaction().disabled,
    }),
    isNativeButton,
  );
  const wrapsAComponent = () =>
    props.renderRoot === undefined && typeof props.component === "function";
  const givenOnRoot = (key: string) => {
    if (wrapsAComponent()) return undefined;
    const given = (props.attributes?.root as Record<string, unknown> | undefined)?.[key];
    return typeof given === "boolean" && key.startsWith("aria-") ? String(given) : given;
  };
  const handleClick = (
    event: MouseEvent & { currentTarget: HTMLButtonElement; target: Element },
  ) => {
    const decision = decideButtonClick(interaction());
    if (!decision.callsHandler) {
      if (decision.preventsDefault) event.preventDefault();
      return;
    }
    invokeClick(
      ("onClick" in props ? props.onClick : undefined) as
        | JSX.EventHandlerUnion<HTMLButtonElement, MouseEvent>
        | undefined,
      event,
    );
  };
  const { root, part } = behaviour.bind(
    createParts(buttonVariables, styles, props, {
      owns: (key) =>
        key === "onClick" ||
        (key === "type" && !("type" in props && props.type !== undefined)) ||
        (key === "aria-disabled" && focusAttrs().ariaDisabled) ||
        (key === "aria-busy" && focusAttrs().ariaBusy),
      own: {
        get type() {
          return (
            (givenOnRoot("type") as JSX.ButtonHTMLAttributes<HTMLButtonElement>["type"]) ??
            (isNativeButton() ? "button" : undefined)
          );
        },
        get disabled() {
          return focusAttrs().disabled ? true : (givenOnRoot("disabled") as boolean | undefined);
        },
        get "aria-disabled"() {
          return focusAttrs().ariaDisabled
            ? "true"
            : (givenOnRoot("aria-disabled") as "true" | "false" | undefined);
        },
        get "aria-busy"() {
          return focusAttrs().ariaBusy
            ? "true"
            : (givenOnRoot("aria-busy") as "true" | "false" | undefined);
        },
      },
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
        "button-fz": () =>
          isCompactSize(props.size) || props.size === "xs" ? undefined : props.size,
        "button-height": () => (isCompactSize(props.size) ? undefined : props.size),
        "button-justify": "justify",
        "button-padding-x": () => (isCompactSize(props.size) ? undefined : props.size),
        "button-radius": "radius",
      },
      mod: () => [
        sizeMod(props.size),
        {
          block: Boolean(props.fullWidth),
          "with-left-section": hasLeftSection(),
          "with-right-section": hasRightSection(),
          disabled: focusAttrs().dataDisabled,
          loading: focusAttrs().dataLoading,
          "has-variant": hasExplicitVariantOrColor(),
        },
      ],
      color: { variants: variantsOfButton, default: unlistedVariant } satisfies ColorOption,
    }),
    {
      root: {
        slot: "root",
        own: { onClick: handleClick },
        ours: ["aria-disabled", "data-disabled", "data-slot", "disabled", "type"],
      },
    },
  );
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root}>
      <Transition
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
      </Transition>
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
