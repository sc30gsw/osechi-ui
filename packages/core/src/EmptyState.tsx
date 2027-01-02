import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import type { ColorOption, OsechiColor } from "#/src/colors.ts";
import { arranged } from "#/src/empty-state-indicators.tsx";
import { EmptyStateContext, type EmptyStatePart } from "#/src/empty-state-context.ts";
import { EmptyStateActions } from "#/src/EmptyStateActions.tsx";
import { EmptyStateDescription } from "#/src/EmptyStateDescription.tsx";
import { EmptyStateIndicator } from "#/src/EmptyStateIndicator.tsx";
import { EmptyStateTitle } from "#/src/EmptyStateTitle.tsx";
import { KeptUntilHydrated } from "#/src/kept-until-hydrated.tsx";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";
import { emptyStateVariables } from "#/src/EmptyState.variables.ts";

type EmptyStateSize = "xs" | "sm" | "md" | "lg" | "xl" | (string & {});

const xs = '[data-size="xs"]';
const sm = '[data-size="sm"]';
const lg = '[data-size="lg"]';
const xl = '[data-size="xl"]';
const left = '[data-align="left"]';
const right = '[data-align="right"]';

const styles = stylex.create({
  root: {
    "--empty-state-body-align": { default: "center", [left]: "flex-start", [right]: "flex-end" },
    "--empty-state-description-fz": {
      default: tokens["--osechi-font-size-sm"],
      [xs]: tokens["--osechi-font-size-xs"],
      [lg]: tokens["--osechi-font-size-md"],
      [xl]: tokens["--osechi-font-size-lg"],
    },
    "--empty-state-gap": {
      default: "0.9375rem",
      [xs]: "0.5625rem",
      [sm]: "0.75rem",
      [lg]: "1.125rem",
      [xl]: "1.5rem",
    },
    "--empty-state-indicator-bg": {
      default: tokens["--osechi-color-default"],
      "[data-variant]": variantColors.background,
    },
    "--empty-state-indicator-color": {
      default: tokens["--osechi-color-muted"],
      "[data-variant]": variantColors.color,
    },
    "--empty-state-indicator-size": {
      default: "3rem",
      [xs]: "2rem",
      [sm]: "2.5rem",
      [lg]: "3.75rem",
      [xl]: "4.5rem",
    },
    "--empty-state-title-fz": {
      default: tokens["--osechi-font-size-lg"],
      [xs]: tokens["--osechi-font-size-sm"],
      [sm]: tokens["--osechi-font-size-md"],
      [lg]: tokens["--osechi-font-size-xl"],
      [xl]: `calc(${tokens["--osechi-font-size-xl"]} * 1.2)`,
    },
    alignItems: { default: "center", [left]: "flex-start", [right]: "flex-start" },
    boxSizing: "border-box",
    display: "flex",
    flexDirection: { default: "column", [left]: "row", [right]: "row-reverse" },
    fontFamily: tokens["--osechi-font-family"],
    gap: "var(--empty-state-gap)",
    textAlign: { default: "center", [left]: "start", [right]: "end" },
  },
  body: {
    alignItems: "var(--empty-state-body-align)",
    display: "flex",
    flexDirection: "column",
    gap: "var(--empty-state-gap)",
    maxWidth: "100%",
    minWidth: 0,
  },
});

const variantsOfEmptyState = ["filled", "light"] as const;

export type EmptyStateProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The size of the icon, the gaps, and the text of the title and the description. An icon sized in `em` follows it. `md` unless given. Any other value looks like `md`. */
    size?: EmptyStateSize;
    /** `center` stacks everything in the middle. `left` and `right` put the icon on that side, with the text beside it, and swap sides in a right-to-left page. */
    align?: "left" | "center" | "right";
    /** Paints a round background in `color` behind the icon. Without it the icon is grey. */
    variant?: (typeof variantsOfEmptyState)[number];
    /** The colour of the icon and its background, where `variant` is given: a palette, a palette's shade or any CSS colour, the primary palette unless given. */
    color?: OsechiColor;
    /** The title, in an `EmptyState.Title`. It is not written as the `title` attribute. A theme's `defaultProps` and `withProps` take it only as text or `false`. */
    title?: JSX.Element;
    /** The description, in an `EmptyState.Description` under the title. */
    description?: JSX.Element;
    /** The icon or the picture, in an `EmptyState.Indicator`. It takes the place of an `EmptyState.Indicator` among the children. It is hidden from assistive technology, so say what it means in the title or the description. */
    icon?: JSX.Element;
    /** Paints a round grey background behind the icon. `variant` paints its own. */
    withIndicatorBackground?: boolean;
    /** What follows the title and the description, such as `EmptyState.Actions`. An `EmptyState.Indicator` in it, the last of several, is drawn before the text. Put a `Loading` or an `Errored` inside the indicator, not around it, or a page rendered on the server draws it among the text. */
    children?: JSX.Element;
  },
  EmptyStatePart
>;

const defaults = defaultsOf<EmptyStateProps>(emptyStateVariables)({ align: "center" });

const rootVariables = rootVariablesOf(emptyStateVariables, defaults, {
  variables: {},
  color: {
    variants: variantsOfEmptyState,
    paints: {
      "--empty-state-indicator-bg": "background",
      "--empty-state-indicator-color": "color",
    },
  } satisfies ColorOption,
});

export function EmptyState(rawProps: EmptyStateProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const paintsAVariant = () => variantsOfEmptyState.some((variant) => variant === props.variant);
  const { root, part } = createParts(emptyStateVariables, styles, props, {
    keep: [
      "align",
      "children",
      "color",
      "description",
      "icon",
      "size",
      "title",
      "variant",
      "withIndicatorBackground",
    ],
    mod: () => [sizeMod(props.size), { align: props.align }],
    ...rootVariables,
  });
  return (
    <div {...root}>
      <EmptyStateContext
        value={{
          withBackground: () => paintsAVariant() || props.withIndicatorBackground === true,
          carried: carrierOf("EmptyState", props, theme, { passesUnstyled: true }),
        }}
      >
        <EmptyStateContent
          part={part}
          icon={props.icon}
          title={props.title}
          description={props.description}
        >
          {props.children}
        </EmptyStateContent>
      </EmptyStateContext>
    </div>
  );
}

type ContentProps = Pick<EmptyStateProps, "icon" | "title" | "description" | "children"> & {
  readonly part: (name: "body") => object;
};

function EmptyStateContent(props: ContentProps) {
  const icon = children(() => props.icon);
  const title = children(() => props.title);
  const description = children(() => props.description);
  const given = children(() => props.children);
  const placed = createMemo(() => arranged(given.toArray()));
  const hasIcon = () => rendersSomething(icon());
  const undrawn = () => (hasIcon() ? placed().indicators : placed().indicators.slice(0, -1));
  const hasTitle = () => rendersSomething(title());
  const hasDescription = () => rendersSomething(description());
  return (
    <>
      <Show when={hasIcon()} fallback={placed().indicators.at(-1)}>
        <EmptyStateIndicator>{icon()}</EmptyStateIndicator>
      </Show>
      <Show when={hasTitle() || hasDescription() || placed().rest.length > 0}>
        <div {...props.part("body")}>
          <Show when={hasTitle()}>
            <EmptyStateTitle>{title()}</EmptyStateTitle>
          </Show>
          <Show when={hasDescription()}>
            <EmptyStateDescription>{description()}</EmptyStateDescription>
          </Show>
          {placed().rest}
        </div>
      </Show>
      <Show when={undrawn().length > 0}>
        <KeptUntilHydrated>{undrawn()}</KeptUntilHydrated>
      </Show>
    </>
  );
}

EmptyState.Indicator = EmptyStateIndicator;
EmptyState.Title = EmptyStateTitle;
EmptyState.Description = EmptyStateDescription;
EmptyState.Actions = EmptyStateActions;
EmptyState.classes = {
  root: stableClass("EmptyState", "root"),
  body: stableClass("EmptyState", "body"),
  indicator: stableClass("EmptyState", "indicator"),
  title: stableClass("EmptyState", "title"),
  description: stableClass("EmptyState", "description"),
  actions: stableClass("EmptyState", "actions"),
};
EmptyState.varsResolver = varsResolverOf(emptyStateVariables, defaults, rootVariables);
EmptyState.extend = extend<EmptyStateProps>;
EmptyState.withProps = withProps(EmptyState);
