import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { createBehaviour, toolbar } from "#/src/headless.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { type ToggleVariant, variantsOfToggle } from "#/src/toggle-look.ts";
import {
  type ToolbarCarriedPart,
  ToolbarContext,
  type ToolbarOrientation,
  type ToolbarSize,
} from "#/src/toolbar-context.ts";
import { createFieldsetState } from "#/src/toolbar-fieldset.ts";
import { toolbarVariables } from "#/src/Toolbar.variables.ts";
import { ToolbarDivider } from "#/src/ToolbarDivider.tsx";
import { ToolbarGroup } from "#/src/ToolbarGroup.tsx";
import { ToolbarToggle } from "#/src/ToolbarToggle.tsx";
import { ToolbarToggleGroup } from "#/src/ToolbarToggleGroup.tsx";
import { ToolbarToggleItem } from "#/src/ToolbarToggleItem.tsx";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const vertical =
  '[data-orientation="vertical"]' satisfies `[data-orientation="${ToolbarOrientation}"]`;

const styles = stylex.create({
  root: {
    "--toolbar-corner": `var(--toolbar-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    "--toolbar-gap": {
      default: "0.5rem",
      '[data-size="xs"]': "0.375rem",
      '[data-size="lg"]': "0.625rem",
      '[data-size="xl"]': "0.75rem",
    },
    "--toolbar-padding": {
      default: "0.25rem",
      '[data-size="xs"]': "0.1875rem",
      '[data-size="md"]': "0.3125rem",
      '[data-size="lg"]': "0.375rem",
      '[data-size="xl"]': "0.5rem",
    },
    "--toolbar-toggle-active-bg": variantColors.background,
    "--toolbar-toggle-active-color": variantColors.color,
    "--toolbar-toggle-active-hover": variantColors.hover,
    "--toolbar-toggle-radius":
      "max(calc(var(--toolbar-corner) - var(--toolbar-padding)), min(var(--toolbar-corner), 0.125rem))",
    "--toolbar-toggle-size": tokens["--osechi-control-height-sm"],
    alignItems: {
      default: "center",
      [vertical]: "stretch",
    },
    backgroundColor: tokens["--osechi-color-surface"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: "var(--toolbar-corner)",
    borderStyle: {
      default: "none",
      "[data-with-border]": "solid",
    },
    borderWidth: "0.0625rem",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    display: "flex",
    flexDirection: {
      default: "row",
      [vertical]: "column",
    },
    flexWrap: "wrap",
    gap: "var(--toolbar-gap)",
    padding: "var(--toolbar-padding)",
    width: {
      default: "auto",
      [vertical]: "fit-content",
    },
  },
});

export type ToolbarProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<ToggleVariant> & {
    /** Which way the toolbar runs, `horizontal` unless given. It picks the arrow keys: left and right, or up and down. */
    orientation?: ToolbarOrientation;
    /** Whether an arrow key goes from the last toggle to the first and back, on unless `false`. */
    loop?: boolean;
    /** The width and the height of the toggles, `sm` unless given. A key of the `control-height` scale also sets the padding, the gap and the text. On a touch screen a toggle is at least 40 pixels. */
    size?: ToolbarSize;
    /** The corners of the toolbar. Those of its toggles follow them, less the padding. */
    radius?: VariableProp<typeof toolbarVariables, "toolbar-radius">;
    /** Draws a border of one pixel, on unless `false`. */
    withBorder?: boolean;
    /** The toggles, alone or in groups, and any other element between them. Each `Toolbar.Toggle` and `Toolbar.ToggleItem` shares the one tab stop, and any other control keeps its own. */
    children?: JSX.Element;
  },
  ToolbarCarriedPart
>;

const defaults = defaultsOf<ToolbarProps>(toolbarVariables)({
  orientation: "horizontal",
  loop: true,
  withBorder: true,
  variant: "filled",
});

export function Toolbar(rawProps: ToolbarProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const behaviour = createBehaviour(toolbar, () => ({
    orientation: props.orientation,
    loop: props.loop,
  }));
  const isInDisabledFieldset = createFieldsetState(behaviour, toolbar.slots);
  const { root } = behaviour.bind(
    createParts(toolbarVariables, styles, props, {
      variables: { "toolbar-radius": "radius", "toolbar-toggle-size": "size" },
      keep: ["children", "loop", "orientation", "size", "withBorder"],
      color: { variants: variantsOfToggle, default: "filled" } satisfies ColorOption,
      mod: () => [
        sizeMod(props.size),
        {
          orientation: props.orientation,
          withBorder: props.withBorder,
        },
      ],
    }),
    { root: { slot: "root", ours: ["data-disabled", "data-orientation", "data-slot"] } },
  );
  return (
    <div {...root}>
      <ToolbarContext
        value={{
          behaviour,
          orientation: () => props.orientation,
          size: () => props.size,
          isInDisabledFieldset,
          carried: carrierOf("Toolbar", props, theme, { passesUnstyled: true }),
        }}
      >
        {props.children}
      </ToolbarContext>
    </div>
  );
}

Toolbar.Divider = ToolbarDivider;
Toolbar.Group = ToolbarGroup;
Toolbar.Toggle = ToolbarToggle;
Toolbar.ToggleGroup = ToolbarToggleGroup;
Toolbar.ToggleItem = ToolbarToggleItem;
Toolbar.classes = {
  root: stableClass("Toolbar", "root"),
  group: stableClass("Toolbar", "group"),
  toggle: stableClass("Toolbar", "toggle"),
  divider: stableClass("Toolbar", "divider"),
};
Toolbar.extend = extend<ToolbarProps>;
Toolbar.withProps = withProps(Toolbar);
