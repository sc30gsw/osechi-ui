import * as stylex from "@stylexjs/stylex";
import { Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  givenUnder,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { type PillStylesContext, usePillGroup } from "#/src/pill-context.ts";
import { usePillsInput } from "#/src/pills-input-context.ts";
import { pillLength, type PillSize } from "#/src/pill-sizes.ts";
import { pillVariables } from "#/src/Pill.variables.ts";
import { PillGroup } from "#/src/PillGroup.tsx";
import { stableClass } from "#/src/stable-class.ts";
import { isLabel } from "#/src/theme-entry.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const disabled = ":is([data-disabled], :has(button:disabled)):not([data-dragging])";
const removeGap = "0.25rem";
const targetOverhang = `(${targetSize.minimum} - 1em)`;
const overhangOnTheText = `min(${targetOverhang} / 2, ${removeGap})`;
const removeHovered = ":has(> button:enabled:hover)";
const removePressed = ":has(> button:enabled:active)";
const contrast = '[data-variant="contrast"]';
const dropBefore = '[data-drag-over="before"]';
const dropAfter = '[data-drag-over="after"]';

const styles = stylex.create({
  root: {
    "--pill-fz": "0.75rem",
    "--pill-height": "1.375rem",
    alignItems: "center",
    backgroundColor: {
      default: `var(--osechi-color-surface-muted, ${`color-mix(in oklch, ${tokens["--osechi-color-text"]} calc(var(--input-grey, 0%) / 12), ${tokens["--osechi-color-default"]})` as const})`,
      [contrast]: tokens["--osechi-color-surface"],
      [removeHovered]: {
        default: null,
        "@media (hover: hover)": `color-mix(in oklch, ${tokens["--osechi-color-text"]} calc(var(--input-grey, 0%) / 12), ${tokens["--osechi-color-default-hover"]})`,
      },
      [removePressed]: `color-mix(in oklch, ${tokens["--osechi-color-text"]} calc(var(--input-grey, 0%) / 12), ${tokens["--osechi-color-default-hover"]})`,
      [`${contrast}${removeHovered}`]: {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-surface-tertiary"],
      },
      [`${contrast}${removePressed}`]: tokens["--osechi-color-surface-tertiary"],
    },
    borderRadius: "var(--pill-radius, 9999px)",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: {
      default: null,
      '[draggable="true"]:not([data-dragging])': "grab",
      "[data-dragging]": "grabbing",
      [`${disabled}:not([draggable="true"])`]: "not-allowed",
    },
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--pill-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    gap: removeGap,
    height: "var(--pill-height)",
    lineHeight: 1,
    maxWidth: "100%",
    minWidth: "var(--pg-pill-min-width, auto)",
    opacity: {
      default: null,
      [disabled]: statuses.disabledOpacity,
      "[data-dragging]": 0.4,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    paddingInline: "calc(2em / 3)",
    position: "relative",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "background-color, color, opacity",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
    whiteSpace: "nowrap",
    "::before": {
      backgroundColor: focusRing.color,
      content: { default: null, [dropBefore]: '""' },
      insetBlock: 0,
      insetInlineStart: {
        default: "-0.25rem",
        ":first-child": "var(--pg-edge-line, -0.25rem)",
      },
      pointerEvents: "none",
      position: "absolute",
      width: "0.125rem",
    },
    "::after": {
      backgroundColor: focusRing.color,
      content: { default: null, [dropAfter]: '""' },
      insetBlock: 0,
      insetInlineEnd: {
        default: "-0.25rem",
        ":last-child": "var(--pg-edge-line, -0.25rem)",
      },
      pointerEvents: "none",
      position: "absolute",
      width: "0.125rem",
    },
  },
  label: {
    cursor: "inherit",
    display: "block",
    height: "100%",
    lineHeight: "var(--pill-height)",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  remove: {
    display: { default: null, ":is(:disabled, [data-disabled])": "none" },
    "::after": {
      insetBlock: `calc((${targetSize.minimum} - var(--cb-size)) / -2)`,
      insetInlineStart: `calc(-1 * ${overhangOnTheText})`,
      insetInlineEnd: `calc(${overhangOnTheText} - ${targetOverhang})`,
    },
  },
});

type PillVariant = "default" | "contrast";

export type PillProps = ElementProps<
  "span",
  typeof styles,
  {
    /** The height and the text size: a named size, or one length for both. Give the length in a unit other than `em`, which the text size counts from the parent's text and the height from the pill's own. The size of the `Pill.Group` unless given, and `sm` with neither. */
    size?: PillSize;
    /** `contrast` paints the pill with the surface colour, for a pill on a filled background. Every pill in a `filled` `PillsInput` has it. */
    variant?: PillVariant;
    /** Round unless given. */
    radius?: VariableProp<typeof pillVariables, "pill-radius">;
    /** Dims the pill and hides its remove button, which stays in view, disabled, when the pill is `unstyled`. In a disabled `Pill.Group` every pill is disabled. */
    disabled?: boolean;
    /** Shows a remove button after the text. A click calls `onRemove`, and the app removes the pill. */
    withRemoveButton?: boolean;
    /** Called when the remove button is clicked. No `onClick` of a parent component hears that click. */
    onRemove?: () => void;
    /** The props of the remove button, a `CloseButton`. It is named `Remove`: with more than one pill, give each an `aria-label` that names its pill. */
    removeButtonProps?: Omit<CloseButtonProps, "size">;
  },
  never,
  PillStylesContext
>;

const defaults = defaultsOf<PillProps>(pillVariables)({ variant: "default" });

const rootVariables = rootVariablesOf(pillVariables, defaults, {
  variables: {
    "pill-fz": (_props, _theme, { size }) => pillLength(size, "fontSize"),
    "pill-height": (_props, _theme, { size }) => pillLength(size, "height"),
    "pill-radius": "radius",
  },
});

export function Pill(rawProps: PillProps) {
  const props = withDefaults(defaults, rawProps);
  const group = usePillGroup();
  const pillsInput = usePillsInput();
  const variant = () => (pillsInput?.isFilled() ? "contrast" : props.variant);
  const size = () => props.size ?? group?.size();
  const isDisabled = () => props.disabled === true || group?.disabled() === true;
  const { root, part } = createParts(pillVariables, styles, props, {
    context: () => ({ size: size() ?? undefined, withinInput: pillsInput !== null }),
    keep: [
      "children",
      "disabled",
      "onRemove",
      "removeButtonProps",
      "size",
      "variant",
      "withRemoveButton",
    ],
    drawnByComponents: ["remove"],
    ...rootVariables,
    mod: () => [
      sizeMod(size()),
      {
        variant: variant(),
        "with-remove": props.withRemoveButton === true && !isDisabled(),
        disabled: isDisabled(),
      },
    ],
    attributesOf: {
      remove: () => {
        const label = givenUnder(props.removeButtonProps, "aria-label");
        return { "aria-label": isLabel(label) ? label : "Remove" };
      },
    },
  });
  return (
    <span {...root}>
      <span {...part("label")}>{props.children}</span>
      <Show when={props.withRemoveButton}>
        <CloseButton
          variant="transparent"
          radius={props.radius}
          iconSize="100%"
          c={{ base: "inherit" }}
          fz={{ base: "inherit" }}
          unstyled={props.unstyled}
          {...part("remove", () => props.removeButtonProps)}
          size="1em"
          disabled={isDisabled() || props.removeButtonProps?.disabled}
          onMouseDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            callHandler(props.removeButtonProps?.onMouseDown, event);
          }}
          onClick={(event) => {
            event.stopPropagation();
            props.onRemove?.();
            callHandler(props.removeButtonProps?.onClick, event);
          }}
        />
      </Show>
    </span>
  );
}

Pill.classes = {
  root: stableClass("Pill", "root"),
  label: stableClass("Pill", "label"),
  remove: stableClass("Pill", "remove"),
};
Pill.Group = PillGroup;
Pill.varsResolver = varsResolverOf(pillVariables, defaults, rootVariables);
Pill.extend = extend<PillProps>;
Pill.withProps = withProps(Pill);
