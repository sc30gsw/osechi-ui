import * as stylex from "@stylexjs/stylex";
import { isServer } from "@solidjs/web";
import { For, runWithOwner, untrack } from "solid-js";
import { disabledMark } from "#/src/button-behaviour.ts";
import { booleanAttribute } from "#/src/css-syntax.ts";
import { sizeMod } from "#/src/box-mod.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { createHeadingControls } from "#/src/create-heading-controls.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import type {
  InitialTableOfContentsData,
  TableOfContentsControlProps,
  TableOfContentsGetControlPropsPayload,
  TableOfContentsScrollSpyOptions,
} from "#/src/table-of-contents-types.ts";
import { tableOfContentsVariables } from "#/src/TableOfContents.variables.ts";
import { shrinks } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { UnstyledButton } from "#/src/UnstyledButton.tsx";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const enabled = ":not(:disabled, [data-disabled])";
const rail = '[data-variant="rail"]';
const painted = ':not([data-variant="none"])';
const active = `[data-active]${painted}`;
const resting = `${enabled}:not([data-active], [data-variant="none"])`;
const mouse = "@media (hover: hover)";
const touch = "@media (pointer: coarse)";
const forcedColors = "@media (forced-colors: active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const rowHeight = "calc(var(--toc-padding-y) * 2 + 1em * 10 / 7)";
const guidelineWidth = "0.0625rem";
const railWidth = "0.125rem";

const withGuideline = "[data-with-guideline]";
const onRightToLeft = `:where(${writingDirection.rightToLeft})`;

const guidelineStops = `${tokens["--osechi-color-separator"]} ${guidelineWidth}, transparent 0`;
const guidelineToRight = `linear-gradient(to right, ${guidelineStops})`;
const guidelineToLeft = `linear-gradient(to left, ${guidelineStops})`;

const lineFromLeft = `inset ${guidelineWidth} 0 ${tokens["--osechi-color-separator"]}`;
const lineFromRight = `inset -${guidelineWidth} 0 ${tokens["--osechi-color-separator"]}`;

const styles = stylex.create({
  root: {
    "--osechic-size-step": {
      default: "0rem",
      '[data-size="xs"]': "-0.125rem",
      '[data-size="md"]': "0.125rem",
      '[data-size="lg"]': "0.25rem",
      '[data-size="xl"]': "0.375rem",
    },
    "--toc-bg": variantColors.background,
    "--toc-line": {
      default: null,
      [withGuideline]: { default: lineFromLeft, [onRightToLeft]: lineFromRight },
    },
    "--toc-color": variantColors.color,
    "--toc-depth-offset": "calc(0.75rem + var(--osechic-size-step))",
    "--toc-padding-x": "calc(0.75rem + var(--osechic-size-step))",
    "--toc-padding-y": "calc(0.3125rem + var(--osechic-size-step) / 2)",
    "--toc-rail-color": "var(--osechic-shade-filled)",
    "--toc-size": {
      default: tokens["--osechi-font-size-sm"],
      '[data-size="xs"]': tokens["--osechi-font-size-xs"],
      '[data-size="md"]': tokens["--osechi-font-size-md"],
      '[data-size="lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="xl"]': tokens["--osechi-font-size-xl"],
    },
    backgroundImage: {
      default: null,
      [withGuideline]: {
        default: guidelineToRight,
        [onRightToLeft]: guidelineToLeft,
        [forcedColors]: "none",
      },
    },
    backgroundOrigin: { default: null, [withGuideline]: "content-box" },
    backgroundRepeat: { default: null, [withGuideline]: "repeat-y" },
    borderInlineStartStyle: {
      default: null,
      [withGuideline]: { default: null, [forcedColors]: "solid" },
    },
    borderInlineStartWidth: {
      default: null,
      [withGuideline]: { default: null, [forcedColors]: guidelineWidth },
    },
    color: tokens["--osechi-color-text"],
    display: "flex",
    flexDirection: "column",
    fontFamily: tokens["--osechi-font-family"],
    isolation: "isolate",
    position: "relative",
  },
  control: {
    WebkitUserSelect: "none",
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [`:hover:not(:active)${resting}`]: {
        default: null,
        [mouse]: tokens["--osechi-color-default"],
      },
      [`:active${resting}`]: tokens["--osechi-color-default-hover"],
      [active]: "var(--toc-bg)",
      [`${active}:hover`]: { default: null, [mouse]: variantColors.hover },
      [`${active}:active${enabled}`]: variantColors.hover,
    },
    borderEndStartRadius: { default: null, [rail]: 0 },
    borderRadius: `var(--toc-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-2xl"]}))`,
    borderStartStartRadius: { default: null, [rail]: 0 },
    boxShadow: { default: null, [`${rail}:not([data-active])`]: "var(--toc-line, none)" },
    color: { default: "inherit", [active]: "var(--toc-color)" },
    display: "flex",
    flexShrink: 0,
    fontSize: { default: null, "[data-variant]": "var(--toc-size)" },
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: "calc(10 / 7)",
    minHeight: { default: null, [touch]: `max(${rowHeight}, 2.75rem)` },
    overflowWrap: "anywhere",
    paddingBlock: "var(--toc-padding-y)",
    paddingInlineEnd: "var(--toc-padding-x)",
    paddingInlineStart: "calc(var(--toc-level) * var(--toc-depth-offset) + var(--toc-padding-x))",
    position: "relative",
    transform: { default: null, [`:active${enabled}`]: shrinks.to98 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}`,
    userSelect: "none",
    width: "100%",
    "::before": {
      backgroundColor: { default: "var(--toc-rail-color)", [forcedColors]: "Highlight" },
      content: {
        default: null,
        [`[data-active]${rail}`]: '""',
        [active]: { default: null, [forcedColors]: '""' },
      },
      insetBlock: 0,
      insetInlineStart: 0,
      pointerEvents: "none",
      position: "absolute",
      width: { default: railWidth, [forcedColors]: "0.25rem" },
      zIndex: 1,
    },
  },
});

const variantsOfTableOfContents = ["rail", "filled", "light", "none"] as const;

type NamedTableOfContentsSize = "xs" | "sm" | "md" | "lg" | "xl";

export type TableOfContentsProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<(typeof variantsOfTableOfContents)[number]> & {
    /** `sm` unless given: the size of the text, the space around it and the offset of a level. A length is taken for the text only. */
    size?: NamedTableOfContentsSize | number | (string & {});
    /** Which headings of the page to list and how to follow them, as `createScrollSpy` takes them. */
    scrollSpyOptions?: TableOfContentsScrollSpyOptions;
    /** The headings to show until those of the page are read, on the server too. Without it nothing shows until then. */
    initialData?: readonly InitialTableOfContentsData[];
    /** Gives the props of each control, in place of the heading's text and the `onClick` that scrolls to it. A heading it returns nothing for keeps both. */
    getControlProps?: (
      payload: TableOfContentsGetControlPropsPayload,
    ) => TableOfContentsControlProps | undefined;
    /** The headings one level below this depth, and those above, have no offset. */
    minDepthToOffset?: number;
    /** The offset of each further level, a number of pixels or any CSS length. It follows `size` unless given. */
    depthOffset?: VariableProp<typeof tableOfContentsVariables, "toc-depth-offset">;
    /** The theme's `defaultRadius` unless given, or `--osechi-radius-2xl` when the theme has none. The `rail` variant rounds the end side only. */
    radius?: VariableProp<typeof tableOfContentsVariables, "toc-radius">;
    /** Draws a line along the start of the controls, in the `rail` variant. */
    withGuideline?: boolean;
    /** Given the function that reads the headings of the page again, in the browser before the headings are read. The server does not call it. */
    reinitializeRef?: (reinitialize: () => void) => void;
    children?: never;
  }
>;

const defaultVariant = "rail";
const defaults = defaultsOf<TableOfContentsProps>(tableOfContentsVariables)({
  variant: defaultVariant,
  minDepthToOffset: 1,
  withGuideline: true,
});

function levelOf(depth: number, minDepthToOffset: number): number {
  return Math.max(depth - minDepthToOffset - 1, 0) || 0;
}

const rootVariables = rootVariablesOf(tableOfContentsVariables, defaults, {
  variables: {
    "toc-depth-offset": "depthOffset",
    "toc-radius": "radius",
    "toc-size": (props) => (isNamedSize(props.size) ? undefined : props.size),
  },
  color: {
    variants: variantsOfTableOfContents,
    default: defaultVariant,
    paints: { "--toc-bg": "background", "--toc-color": "color", "--toc-rail-color": "solid" },
  } satisfies ColorOption,
});

export function TableOfContents(rawProps: TableOfContentsProps) {
  const props = withDefaults(defaults, rawProps);
  const { controls, reinitialize } = createHeadingControls(props);
  const { root, part } = createParts(tableOfContentsVariables, styles, props, {
    drawnByComponents: ["control"],
    keep: [
      "children",
      "getControlProps",
      "initialData",
      "minDepthToOffset",
      "reinitializeRef",
      "scrollSpyOptions",
      "size",
      "withGuideline",
    ],
    ...rootVariables,
    mod: () => [
      sizeMod(props.size),
      { "with-guideline": props.withGuideline && props.variant === "rail" },
    ],
  });
  const givesReinitialize = untrack(() => props.reinitializeRef);
  if (!isServer) runWithOwner(null, () => givesReinitialize?.(reinitialize));
  return (
    <div {...root}>
      <For each={controls()}>
        {({ isActive, depth, given }) => (
          <UnstyledButton
            variant={props.variant}
            unstyled={props.unstyled}
            data-active={isActive() ? "" : undefined}
            aria-current={isActive() ? "location" : undefined}
            {...part(
              "control",
              () => ({
                ...given(),
                style: [{ "--toc-level": levelOf(depth(), props.minDepthToOffset) }, given().style],
              }),
              ({ disabled, "data-disabled": marked }) =>
                disabledMark({ disabled: booleanAttribute(disabled), "data-disabled": marked }) ===
                undefined,
            )}
          />
        )}
      </For>
    </div>
  );
}

TableOfContents.classes = {
  root: stableClass("TableOfContents", "root"),
  control: stableClass("TableOfContents", "control"),
};
TableOfContents.varsResolver = varsResolverOf(tableOfContentsVariables, defaults, rootVariables);
TableOfContents.extend = extend<TableOfContentsProps>;
TableOfContents.withProps = withProps(TableOfContents);
