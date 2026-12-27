import * as stylex from "@stylexjs/stylex";
import { applyRef, type JSX } from "@solidjs/web";
import { createEffect, createMemo, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import { checkboxVariables } from "#/src/Checkbox.variables.ts";
import { useCheckboxGroup } from "#/src/checkbox-context.ts";
import { CheckboxIcon } from "#/src/checkbox-icon.tsx";
import { checkboxLengths, checkboxSizes } from "#/src/checkbox-shape.stylex.ts";
import { inlineControlLengths, inlineControlMotion } from "#/src/inline-control.stylex.ts";
import { isGiven } from "#/src/is-given.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  type CheckboxIconComponent,
  type CheckboxSize,
  type CheckboxVariant,
  checkboxVariants,
} from "#/src/checkbox-types.ts";
import { CheckboxCard } from "#/src/CheckboxCard.tsx";
import { CheckboxGroup } from "#/src/CheckboxGroup.tsx";
import { CheckboxIndicator } from "#/src/CheckboxIndicator.tsx";
import type { ColorOption, ColorProps, OsechiColor } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { createHeldChecked } from "#/src/held-checked.ts";
import {
  createInlineField,
  InlineFieldMessages,
  type InlineMessagePart,
} from "#/src/inline-field.tsx";
import type { InputDivProps } from "#/src/input-field-props.ts";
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
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { wrappedRoot } from "#/src/wrapped-root.ts";

const variant = {
  light: '[data-variant="light"]',
  outline: '[data-variant="outline"]',
} as const;
const labelAtTheLeft = '[data-label-position="left"]';
const drawn = "[data-drawn]";
const holdsADisabledInput = ":has(> * > :disabled)";

const grey = `color-mix(in oklab, ${tokens["--osechi-color-fill"]} var(--osechi-field-fill, 0%), transparent)`;

const styles = stylex.create({
  root: {
    "--checkbox-bg": variantColors.background,
    "--checkbox-border": {
      default: "var(--checkbox-color)",
      [variant.light]: "transparent",
    },
    "--checkbox-color": {
      default: variantColors.background,
      [variant.light]: variantColors.color,
      [variant.outline]: variantColors.border,
    },
    "--checkbox-fill": {
      default: "var(--checkbox-color)",
      [variant.light]: "var(--checkbox-bg)",
      [variant.outline]: "transparent",
    },
    "--checkbox-gap-end": {
      default: "0px",
      [labelAtTheLeft]: inlineControlLengths.gap,
    },
    "--checkbox-gap-start": {
      default: inlineControlLengths.gap,
      [labelAtTheLeft]: "0px",
    },
    "--checkbox-icon-color": variantColors.color,
    "--checkbox-label-size": tokens["--osechi-font-size-sm"],
    "--checkbox-line-height":
      "max(var(--checkbox-size), calc(var(--checkbox-label-size) * 10 / 7))",
    "--checkbox-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-md"]})`,
    "--checkbox-size": {
      default: checkboxSizes.sm,
      '[data-size="xs"]': checkboxSizes.xs,
      '[data-size="md"]': checkboxSizes.md,
      '[data-size="lg"]': checkboxSizes.lg,
      '[data-size="xl"]': checkboxSizes.xl,
    },
    WebkitTapHighlightColor: "transparent",
  },
  body: {
    "--checkbox-cursor": {
      default: "pointer",
      [holdsADisabledInput]: "not-allowed",
    },
    "--checkbox-opacity": {
      default: 1,
      [holdsADisabledInput]: statuses.disabledOpacity,
    },
    display: "flex",
    paddingBlock: `max(0px, calc((${targetSize.minimum} - var(--checkbox-line-height)) / 2))`,
  },
  inner: {
    "--checkbox-icon-opacity": {
      default: 0,
      ":has(> :checked)": 1,
      ":has(> [data-indeterminate])": 1,
    },
    "--checkbox-icon-transform": {
      default: "scale(0.7)",
      ":has(> :checked)": "none",
      ":has(> [data-indeterminate])": "none",
    },
    "--checkbox-icon-undrawn": {
      default: "15.4",
      ":has(> :checked)": "0",
      ":has(> [data-indeterminate])": "0",
    },
    flexShrink: 0,
    height: "var(--checkbox-size)",
    marginBlock: "calc((var(--checkbox-line-height) - var(--checkbox-size)) / 2)",
    opacity: "var(--checkbox-opacity)",
    order: {
      default: 0,
      [labelAtTheLeft]: 1,
    },
    position: "relative",
    width: "var(--checkbox-size)",
  },
  input: {
    appearance: "none",
    backgroundColor: {
      default: tokens["--osechi-color-surface"],
      ":checked": "var(--checkbox-fill)",
      "[data-indeterminate]": "var(--checkbox-fill)",
    },
    backgroundImage: {
      default: `linear-gradient(${grey}, ${grey})`,
      ":checked": "none",
      "[data-indeterminate]": "none",
    },
    borderColor: {
      default: "transparent",
      ":checked": "var(--checkbox-border)",
      "[data-indeterminate]": "var(--checkbox-border)",
      "[data-with-error-styles]:user-invalid": "transparent",
      "[data-with-error-styles][data-error]": "transparent",
    },
    borderRadius: "var(--checkbox-radius)",
    borderStyle: "solid",
    borderWidth: inlineControlLengths.border,
    boxShadow: `var(--osechi-field-shadow, ${tokens["--osechi-shadow-xs"]})`,
    boxSizing: "border-box",
    cursor: "var(--checkbox-cursor)",
    display: "block",
    height: "var(--checkbox-size)",
    margin: 0,
    outlineColor: {
      default: focusRing.color,
      "[data-with-error-styles]:user-invalid": tokens["--osechi-color-error"],
      "[data-with-error-styles][data-error]": tokens["--osechi-color-error"],
    },
    outlineOffset: {
      default: focusRing.outside,
      "[data-with-error-styles]:user-invalid": focusRing.flush,
      "[data-with-error-styles][data-error]": focusRing.flush,
    },
    outlineStyle: "solid",
    outlineWidth: {
      default: "0px",
      ":focus-visible": focusRing.width,
      "[data-with-error-styles]:user-invalid": {
        default: inlineControlLengths.border,
        ":focus-visible": focusRing.width,
      },
      "[data-with-error-styles][data-error]": {
        default: inlineControlLengths.border,
        ":focus-visible": focusRing.width,
      },
    },
    padding: 0,
    position: "relative",
    transitionDuration: {
      default: inlineControlMotion.duration,
      ":checked": "0s",
      "[data-indeterminate]": "0s",
    },
    transitionProperty: {
      default: "background-color, border-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "var(--checkbox-size)",
    "::before": {
      borderRadius: "inherit",
      boxShadow: {
        default: `inset 0 0 0 calc(var(--checkbox-size) / 2) ${tokens["--osechi-color-surface"]}`,
        ":checked": `inset 0 0 0 0 ${tokens["--osechi-color-surface"]}`,
        "[data-indeterminate]": `inset 0 0 0 0 ${tokens["--osechi-color-surface"]}`,
      },
      content: '""',
      inset: `calc(-1 * ${inlineControlLengths.border})`,
      opacity: {
        default: 0,
        ":checked": 1,
        "[data-indeterminate]": 1,
      },
      position: "absolute",
      transitionDuration: {
        default: "0s",
        ":checked": inlineControlMotion.duration,
        "[data-indeterminate]": inlineControlMotion.duration,
      },
      transitionProperty: {
        default: "box-shadow",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
      transitionTimingFunction: tokens["--osechi-ease-out"],
    },
    "::after": {
      content: '""',
      inset: `calc((${targetSize.minimum} - var(--checkbox-size)) / -2 - ${inlineControlLengths.border})`,
      position: "absolute",
    },
  },
  icon: {
    alignItems: "center",
    color: "var(--checkbox-icon-color)",
    display: "flex",
    inset: checkboxLengths.iconInset,
    justifyContent: "center",
    opacity: "var(--checkbox-icon-opacity)",
    pointerEvents: "none",
    position: "absolute",
    strokeDasharray: {
      default: null,
      [drawn]: "14 28",
    },
    strokeDashoffset: {
      default: null,
      [drawn]: "var(--checkbox-icon-undrawn)",
    },
    transform: {
      default: "var(--checkbox-icon-transform)",
      [drawn]: "none",
    },
    transitionDuration: {
      default: inlineControlMotion.iconDuration,
      [drawn]: `${inlineControlMotion.iconDuration}, ${inlineControlMotion.lineDuration}`,
    },
    transitionProperty: {
      default: "opacity, transform",
      [drawn]: {
        default: "opacity, stroke-dashoffset",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  labelWrapper: {
    display: "flex",
    flexDirection: "column",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--checkbox-label-size)",
    lineHeight: "var(--checkbox-line-height)",
    minWidth: 0,
    paddingInlineEnd: {
      default: "var(--checkbox-gap-end)",
      ":empty": 0,
    },
    paddingInlineStart: {
      default: "var(--checkbox-gap-start)",
      ":empty": 0,
    },
    rowGap: "0.25rem",
  },
  label: {
    color: tokens["--osechi-color-text"],
    cursor: "var(--checkbox-cursor)",
    fontWeight: 500,
    marginInlineEnd: "calc(var(--checkbox-gap-end) * -1)",
    marginInlineStart: "calc(var(--checkbox-gap-start) * -1)",
    opacity: "var(--checkbox-opacity)",
    overflowWrap: "break-word",
    paddingInlineEnd: "var(--checkbox-gap-end)",
    paddingInlineStart: "var(--checkbox-gap-start)",
    userSelect: "none",
  },
});

export type CheckboxProps = ElementProps<
  "input",
  typeof styles,
  ColorProps<CheckboxVariant> & {
    /** The side of the box, from `xs` to `xl`, a number of pixels or any CSS length, `sm` unless given; the text of the label and of the messages grows with it. In a `Checkbox.Group`, the group's unless given. */
    size?: VariableProp<typeof checkboxVariables, "checkbox-size", CheckboxSize>;
    /** The theme's `defaultRadius` unless given, or the `md` radius when the theme has none. */
    radius?: VariableProp<typeof checkboxVariables, "checkbox-radius">;
    /** The colour of the icon, over the one of the variant and of `autoContrast`. */
    iconColor?: VariableProp<typeof checkboxVariables, "checkbox-icon-color", OsechiColor>;
    /** The component that draws the icon of a box that is ticked or partly checked, in place of the tick and the dash. */
    icon?: CheckboxIconComponent;
    /** A `<label>` beside the box. A press on it is a press on the box. */
    label?: JSX.Element;
    labelPosition?: "left" | "right";
    /** Shown under the label, and named in the input's `aria-describedby`. */
    description?: JSX.Element;
    /** Marks the input as invalid. Anything but `true` also shows under the description, and is named in the input's `aria-describedby`. */
    error?: JSX.Element;
    /** Whether an `error`, or a value the browser finds invalid once the user has changed it or tried to submit the form, draws the box in the error colour. */
    withErrorStyles?: boolean;
    /** Whether the box is ticked. A press the app does not take is undone after the event, so a handler of an element around it still reads the new state. In a `Checkbox.Group` the group's value decides instead. */
    checked?: boolean;
    /** Whether the box is ticked at the start when no `checked` is given. A reset of the form brings it back; with `checked`, or in a `Checkbox.Group`, a reset leaves the box as the app or the group has it. */
    defaultChecked?: boolean;
    /** Shows a dash in place of the tick, and the box as partly checked to assistive technology until it is pressed. It changes neither `checked` nor what a form sends. */
    indeterminate?: boolean;
    /** Keeps the user from changing the box, which still takes focus. */
    readOnly?: boolean;
    readonly?: never;
    type?: never;
    children?: never;
    disabled?: boolean;
    /** The props of the root's `<div>`, over `attributes.root` and what the component writes there. Its `class` joins the root's, and its `style` sits over `style`. */
    wrapperProps?: InputDivProps;
    rootRef?: (element: HTMLDivElement) => void;
  },
  InlineMessagePart
>;

const isTheType = (key: PropertyKey) => key === "type";
const valueInAForm = (value: CheckboxProps["value"]) => value ?? "on";
const unlistedVariant = "filled";
const defaults = defaultsOf<CheckboxProps>(checkboxVariables)({
  labelPosition: "right",
  variant: unlistedVariant,
  withErrorStyles: true,
});

export function Checkbox(rawProps: CheckboxProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const group = useCheckboxGroup();
  const field = createInlineField(props);
  const size = () => props.size ?? group?.size() ?? undefined;
  const groupValue = () => valueInAForm(props.value);
  const disabled = () => props.disabled === true || group?.locks(groupValue()) === true;
  const held = () => group?.has(groupValue()) ?? props.checked ?? undefined;
  const { ref, showAfterTheEvent } = createHeldChecked(held);
  let control: HTMLInputElement | undefined;
  createEffect(
    createMemo(() => props.indeterminate === true),
    (indeterminate) => {
      if (control !== undefined) control.indeterminate = indeterminate;
    },
  );
  const { root, part } = createParts(checkboxVariables, styles, props, {
    control: "input",
    owns: isTheType,
    fallback: {
      "aria-invalid": () => (field.isInvalid() ? ("true" as const) : undefined),
    },
    keep: [
      "checked",
      "children",
      "defaultChecked",
      "description",
      "disabled",
      "error",
      "icon",
      "indeterminate",
      "label",
      "labelPosition",
      "readOnly",
      "readonly",
      "rootRef",
      "size",
      "type",
      "withErrorStyles",
      "wrapperProps",
    ],
    variables: {
      "checkbox-icon-color": "iconColor",
      "checkbox-label-size": size,
      "checkbox-radius": "radius",
      "checkbox-size": () => (isNamedSize(size()) ? undefined : size()),
    },
    mod: () => [
      sizeMod(size()),
      { checked: held() === true || props.checked === true, labelPosition: props.labelPosition },
    ],
    color: { variants: checkboxVariants, default: unlistedVariant } satisfies ColorOption,
  });
  const input = part("input");
  const wrapped = wrappedRoot(root, props, () => props.wrapperProps);
  const handleClick = (event: MouseEvent) => {
    if (props.readOnly) event.preventDefault();
    callHandler(props.onClick, event);
  };
  const handleChange = (event: Event & { currentTarget: HTMLInputElement }) => {
    const onChange = props.onChange;
    showAfterTheEvent();
    group?.press(typeof props.value === "number" ? props.value : event.currentTarget.value);
    callHandler(onChange, event);
  };
  return (
    <div {...root} inert={props.inert} {...wrapped}>
      <div {...part("body")}>
        <div {...part("inner")} data-label-position={props.labelPosition}>
          <input
            type="checkbox"
            {...input}
            ref={(element) => {
              control = element;
              ref(element);
              if (props.ref) applyRef(props.ref as (element: HTMLInputElement) => void, element);
            }}
            id={field.id()}
            aria-describedby={field.describedBy()}
            data-error={field.isInvalid() ? "" : undefined}
            data-indeterminate={props.indeterminate ? "" : undefined}
            data-with-error-styles={props.withErrorStyles ? "" : undefined}
            defaultChecked={held() ?? props.defaultChecked}
            disabled={disabled()}
            onChange={handleChange}
            onClick={handleClick}
            readonly={props.readOnly}
          />
          <span {...part("icon")} data-drawn={isGiven(props.icon) ? undefined : ""}>
            <CheckboxIcon icon={props.icon} indeterminate={props.indeterminate} />
          </span>
        </div>
        <div {...part("labelWrapper")} data-disabled={disabled() ? "" : undefined}>
          <Show when={rendersSomething(field.label())}>
            <label {...part("label")} for={field.id()} data-disabled={disabled() ? "" : undefined}>
              {field.label()}
            </label>
          </Show>
          <InlineFieldMessages
            field={field}
            size={size()}
            carrier={carrierOf("Checkbox", props, theme, { passesUnstyled: true })}
          />
        </div>
      </div>
    </div>
  );
}

Checkbox.Group = CheckboxGroup;
Checkbox.Card = CheckboxCard;
Checkbox.Indicator = CheckboxIndicator;
Checkbox.classes = {
  root: stableClass("Checkbox", "root"),
  body: stableClass("Checkbox", "body"),
  inner: stableClass("Checkbox", "inner"),
  input: stableClass("Checkbox", "input"),
  icon: stableClass("Checkbox", "icon"),
  labelWrapper: stableClass("Checkbox", "labelWrapper"),
  label: stableClass("Checkbox", "label"),
  description: stableClass("Checkbox", "description"),
  error: stableClass("Checkbox", "error"),
};
Checkbox.extend = extend<CheckboxProps>;
Checkbox.withProps = withProps(Checkbox);
