import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { CheckIcon } from "#/src/check-icon.tsx";
import { useChipGroup } from "#/src/chip-context.ts";
import { type ChipSize, type ChipValue, type ChipVariant, chipVariants } from "#/src/chip-types.ts";
import { chipVariables } from "#/src/Chip.variables.ts";
import { ChipGroup } from "#/src/ChipGroup.tsx";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { clickUnlessReadOnly, valueInAForm } from "#/src/inline-field.tsx";
import type { InputDivProps } from "#/src/input-field-props.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { showEveryRadioAgain, showsItsStateAgain } from "#/src/radio-shown-again.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { createShownChecked } from "#/src/shown-checked.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { wrappedRoot } from "#/src/wrapped-root.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const outline = '[data-variant="outline"]';
const isOn = ":has(> :checked)";
const isDisabled = ":has(> :disabled)";
const isHovered = ":has(> :enabled:hover)";
const isPressed = ":has(> :enabled:active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    "--chip-bd": {
      default: "transparent",
      [outline]: {
        default: tokens["--osechi-color-border"],
        [isOn]: variantColors.border,
      },
    },
    "--chip-bg": {
      default: variantColors.background,
      [outline]: "transparent",
    },
    "--chip-checked-padding": {
      default: "0.625rem",
      '[data-size="xs"]': "0.5125rem",
      '[data-size="md"]': "0.73125rem",
      '[data-size="lg"]': "0.84375rem",
      '[data-size="xl"]': "0.98125rem",
    },
    "--chip-color": variantColors.color,
    "--chip-cursor": {
      default: tokens["--osechi-cursor-type"],
      [isDisabled]: "not-allowed",
    },
    "--chip-fz": {
      default: tokens["--osechi-font-size-sm"],
      '[data-size="xs"]': tokens["--osechi-font-size-xs"],
      '[data-size="md"]': tokens["--osechi-font-size-md"],
      '[data-size="lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="xl"]': tokens["--osechi-font-size-xl"],
    },
    "--chip-ground": {
      default: "var(--chip-off)",
      [isHovered]: {
        default: null,
        "@media (hover: hover)": "var(--chip-off-hover)",
      },
      [isPressed]: "var(--chip-off-hover)",
      [isOn]: {
        default: "var(--chip-bg)",
        [isHovered]: {
          default: null,
          "@media (hover: hover)": "var(--chip-hover)",
        },
        [isPressed]: "var(--chip-hover)",
      },
    },
    "--chip-hover": variantColors.hover,
    "--chip-icon-size": {
      default: "0.75rem",
      '[data-size="xs"]': "0.5625rem",
      '[data-size="md"]': "0.875rem",
      '[data-size="lg"]': "1rem",
      '[data-size="xl"]': "1.125rem",
    },
    "--chip-off": {
      default: tokens["--osechi-color-default"],
      [outline]: "transparent",
    },
    "--chip-off-hover": {
      default: tokens["--osechi-color-default-hover"],
      [outline]: tokens["--osechi-color-default"],
    },
    "--chip-opacity": {
      default: 1,
      [isDisabled]: statuses.disabledOpacity,
    },
    "--chip-outline": {
      default: "none",
      ":has(> :focus-visible)": "solid",
    },
    "--chip-padding": {
      default: "1.25rem",
      '[data-size="xs"]': "1rem",
      '[data-size="md"]': "1.5rem",
      '[data-size="lg"]': "1.75rem",
      '[data-size="xl"]': "2rem",
    },
    "--chip-press": {
      default: "none",
      [isPressed]: {
        default: "scale(0.97)",
        [reducedMotion]: "none",
      },
    },
    "--chip-radius": "9999px",
    "--chip-size": {
      default: "1.75rem",
      '[data-size="xs"]': "1.5rem",
      '[data-size="md"]': "2rem",
      '[data-size="lg"]': "2.25rem",
      '[data-size="xl"]': "2.5rem",
    },
    "--chip-spacing": {
      default: "0.75rem",
      '[data-size="xs"]': "0.625rem",
      '[data-size="md"]': "1rem",
      '[data-size="lg"]': "1.25rem",
      '[data-size="xl"]': "1.375rem",
    },
    "--chip-text": {
      default: tokens["--osechi-color-text"],
      [isOn]: {
        default: "var(--chip-color)",
        [outline]: tokens["--osechi-color-text"],
      },
    },
    WebkitTapHighlightColor: "transparent",
    display: "grid",
    justifyContent: "start",
  },
  input: {
    cursor: "var(--chip-cursor)",
    gridArea: "1 / 1",
    height: "100%",
    margin: 0,
    opacity: 0,
    padding: 0,
    width: "100%",
    zIndex: 1,
  },
  label: {
    alignItems: "center",
    backgroundColor: "var(--chip-ground)",
    borderColor: "var(--chip-bd)",
    borderRadius: "var(--chip-radius)",
    borderStyle: "solid",
    borderWidth: "0.0625rem",
    boxSizing: "border-box",
    color: "var(--chip-text)",
    cursor: "var(--chip-cursor)",
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--chip-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    gridArea: "1 / 1",
    height: "var(--chip-size)",
    lineHeight: 1,
    opacity: "var(--chip-opacity)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: "var(--chip-outline)",
    outlineWidth: focusRing.width,
    paddingInline: {
      default: "var(--chip-padding)",
      "[data-with-icon]": "var(--chip-checked-padding)",
    },
    transform: "var(--chip-press)",
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color, border-color",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}, ${tokens["--osechi-ease-out"]}`,
    userSelect: "none",
    whiteSpace: "nowrap",
  },
  iconWrapper: {
    alignItems: "center",
    color: "var(--chip-color)",
    display: "flex",
    flexShrink: 0,
    height: "var(--chip-icon-size)",
    overflow: "hidden",
    width: "calc(var(--chip-icon-size) + var(--chip-spacing) / 1.5)",
  },
  checkIcon: {
    display: "block",
    height: "var(--chip-icon-size)",
    width: "var(--chip-icon-size)",
  },
});

export type ChipProps = ElementProps<
  "input",
  typeof styles,
  ColorProps<ChipVariant> & {
    /** The text of the chip, which names its input. A press anywhere on the chip is a press on the input. */
    children?: JSX.Element;
    /** What the chip stands for in the `Chip.Group` around it, and what a form sends as text, `"on"` unless given. */
    value?: ChipValue;
    /** Whether the input is a checkbox or a radio. Radios of one `name` turn each other off. A `Chip.Group` decides instead. */
    type?: "checkbox" | "radio";
    /** The height, the padding and the size of the text and the icon, `sm` unless given. */
    size?: ChipSize;
    /** Fully round unless given, whatever the theme's `defaultRadius` is. */
    radius?: VariableProp<typeof chipVariables, "chip-radius">;
    /** Shown before the text while the chip is on, in place of the tick. `null` and `false` show none. */
    icon?: Exclude<JSX.Element, true>;
    /** Whether the chip is on. A press the app does not take is undone after the event. In a `Chip.Group` the group's value decides instead. */
    checked?: boolean;
    /** Whether the chip is on at the start when no `checked` is given. A reset of the form brings it back; with `checked`, or in a `Chip.Group`, a reset leaves the chip as the app or the group has it. */
    defaultChecked?: boolean;
    /** Called with the state a press asks for, after the `Chip.Group` around it. */
    onChange?: (checked: boolean) => void;
    /** Keeps the user from changing the chip, which still takes focus. */
    readOnly?: boolean;
    readonly?: never;
    disabled?: boolean;
    /** The props of the root's `<div>`, over `attributes.root` and what the component writes there. Its `class` joins the root's, and its `style` sits over `style`. */
    wrapperProps?: InputDivProps;
    rootRef?: (element: HTMLDivElement) => void;
  }
>;

const unlistedVariant = "filled";
const defaults = defaultsOf<ChipProps>(chipVariables)({
  type: "checkbox",
  variant: unlistedVariant,
});

function iconOf(given: unknown): "none" | "own" | "tick" {
  if (given === null || given === false) return "none";
  return rendersSomething(given) ? "own" : "tick";
}

const rootVariables = rootVariablesOf(chipVariables, defaults, {
  variables: { "chip-radius": "radius" },
  color: {
    variants: chipVariants,
    default: unlistedVariant,
    paints: {
      "--chip-bg": (variant) => (variant === "outline" ? "transparent" : "background"),
      "--chip-hover": "hover",
      "--chip-color": "color",
      "--chip-bd": "border",
    },
  } satisfies ColorOption,
});

export function Chip(rawProps: ChipProps) {
  const props = withDefaults(defaults, rawProps);
  const group = useChipGroup();
  const generatedId = createUniqueId();
  const id = () => textId(props.id) ?? generatedId;
  const value = () => valueInAForm(props.value);
  const held = () => group?.has(value()) ?? props.checked ?? undefined;
  const { ref, shown, showAfterTheEvent } = createShownChecked(
    held,
    () => props.defaultChecked,
    () => props.readOnly,
  );
  const type = () => {
    if (group === null) return props.type;
    return group.multiple() ? "checkbox" : "radio";
  };
  const icon = children(() => props.icon);
  const iconShown = () => (shown() ? iconOf(icon()) : "none");
  const flag = (given: boolean | undefined) => (given ? "" : undefined);
  const { root, part } = createParts(chipVariables, styles, props, {
    control: "input",
    keep: [
      "checked",
      "children",
      "defaultChecked",
      "disabled",
      "icon",
      "onChange",
      "readOnly",
      "readonly",
      "rootRef",
      "size",
      "type",
      "value",
      "wrapperProps",
    ],
    ...rootVariables,
    mod: () => [sizeMod(props.size)],
  });
  const input = part("input");
  const wrapped = wrappedRoot(root, props, () => props.wrapperProps);
  const handleChange = (event: Event & { currentTarget: HTMLInputElement }) => {
    const onChange = props.onChange;
    const { checked } = event.currentTarget;
    if (event.currentTarget.type === "radio") showEveryRadioAgain(event.currentTarget);
    else showAfterTheEvent();
    group?.press(value());
    onChange?.(checked);
  };
  return (
    <div {...root} inert={props.inert} {...wrapped}>
      <input
        {...input}
        ref={(element) => {
          ref(element);
          showsItsStateAgain.set(element, showAfterTheEvent);
        }}
        type={type()}
        id={id()}
        defaultChecked={held() ?? props.defaultChecked}
        disabled={props.disabled}
        name={props.name ?? group?.name()}
        onChange={handleChange}
        onClick={clickUnlessReadOnly(props)}
        readonly={props.readOnly}
        value={props.value === undefined || props.value === null ? undefined : String(props.value)}
      />
      <label
        {...part("label")}
        for={id()}
        data-checked={flag(shown())}
        data-disabled={flag(props.disabled)}
        data-with-icon={flag(iconShown() !== "none")}
      >
        <Show when={iconShown() !== "none"}>
          <span {...part("iconWrapper")}>
            <Show
              when={iconShown() === "own"}
              fallback={
                <span {...part("checkIcon")}>
                  <CheckIcon width="100%" height="100%" />
                </span>
              }
            >
              {icon()}
            </Show>
          </span>
        </Show>
        <span>{props.children}</span>
      </label>
    </div>
  );
}

Chip.Group = ChipGroup;
Chip.classes = {
  root: stableClass("Chip", "root"),
  input: stableClass("Chip", "input"),
  label: stableClass("Chip", "label"),
  iconWrapper: stableClass("Chip", "iconWrapper"),
  checkIcon: stableClass("Chip", "checkIcon"),
};
Chip.varsResolver = varsResolverOf(chipVariables, defaults, rootVariables);
Chip.extend = extend<ChipProps>;
Chip.withProps = withProps(Chip);
