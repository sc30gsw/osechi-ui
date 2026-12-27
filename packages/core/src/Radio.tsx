import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { ColorOption, ColorProps, OsechiColor } from "#/src/colors.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { createHeldChecked } from "#/src/held-checked.ts";
import {
  inlineControlLengths,
  inlineControlMotion,
  inlineControlSizes,
} from "#/src/inline-control.stylex.ts";
import {
  createInlineField,
  InlineFieldMessages,
  type InlineMessagePart,
} from "#/src/inline-field.tsx";
import type { InputDivProps } from "#/src/input-field-props.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { useRadioGroup } from "#/src/radio-context.ts";
import { RadioDot } from "#/src/radio-dot.tsx";
import { radioIcon } from "#/src/radio-shape.stylex.ts";
import { showEveryRadioAgain, showsItsStateAgain } from "#/src/radio-shown-again.ts";
import {
  type RadioIconComponent,
  type RadioSize,
  type RadioVariant,
  radioVariants,
  type RadioValue,
} from "#/src/radio-types.ts";
import { radioVariables } from "#/src/Radio.variables.ts";
import { RadioCard } from "#/src/RadioCard.tsx";
import { RadioGroup } from "#/src/RadioGroup.tsx";
import { RadioIndicator } from "#/src/RadioIndicator.tsx";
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
const holdsADisabledInput = ":has(> * > :disabled)";

const styles = stylex.create({
  root: {
    "--radio-bg": variantColors.background,
    "--radio-border": {
      default: "var(--radio-color)",
      [variant.light]: "transparent",
    },
    "--radio-color": {
      default: variantColors.background,
      [variant.light]: variantColors.color,
      [variant.outline]: variantColors.border,
    },
    "--radio-fill": {
      default: "var(--radio-color)",
      [variant.light]: "var(--radio-bg)",
      [variant.outline]: "transparent",
    },
    "--radio-gap-end": {
      default: "0px",
      [labelAtTheLeft]: inlineControlLengths.gap,
    },
    "--radio-gap-start": {
      default: inlineControlLengths.gap,
      [labelAtTheLeft]: "0px",
    },
    "--radio-icon-color": variantColors.color,
    "--radio-label-size": tokens["--osechi-font-size-sm"],
    "--radio-line-height": "max(var(--radio-size), calc(var(--radio-label-size) * 10 / 7))",
    "--radio-icon-size": `calc(var(--radio-size) * ${radioIcon.share})`,
    "--radio-radius": "var(--radio-size)",
    "--radio-size": {
      default: inlineControlSizes.sm,
      '[data-size="xs"]': inlineControlSizes.xs,
      '[data-size="md"]': inlineControlSizes.md,
      '[data-size="lg"]': inlineControlSizes.lg,
      '[data-size="xl"]': inlineControlSizes.xl,
    },
    WebkitTapHighlightColor: "transparent",
  },
  body: {
    "--radio-cursor": {
      default: tokens["--osechi-cursor-type"],
      [holdsADisabledInput]: "not-allowed",
    },
    "--radio-opacity": {
      default: 1,
      [holdsADisabledInput]: statuses.disabledOpacity,
    },
    display: "flex",
    paddingBlock: `max(0px, calc((${targetSize.minimum} - var(--radio-line-height)) / 2))`,
  },
  inner: {
    "--radio-icon-opacity": {
      default: 0,
      ":has(> :checked)": 1,
    },
    "--radio-icon-transform": {
      default: radioIcon.hidden,
      ":has(> :checked)": "none",
    },
    flexShrink: 0,
    height: "var(--radio-size)",
    marginBlock: "calc((var(--radio-line-height) - var(--radio-size)) / 2)",
    opacity: "var(--radio-opacity)",
    order: {
      default: 0,
      [labelAtTheLeft]: 1,
    },
    position: "relative",
    width: "var(--radio-size)",
  },
  radio: {
    appearance: "none",
    backgroundColor: {
      default: tokens["--osechi-color-body"],
      ":checked": "var(--radio-fill)",
    },
    borderColor: {
      default: tokens["--osechi-color-border"],
      ":checked": "var(--radio-border)",
      "[data-with-error-styles]:user-invalid": "transparent",
      "[data-with-error-styles][data-error]": "transparent",
    },
    borderRadius: "var(--radio-radius)",
    borderStyle: "solid",
    borderWidth: inlineControlLengths.border,
    boxSizing: "border-box",
    cursor: "var(--radio-cursor)",
    display: "block",
    height: "var(--radio-size)",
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
    transitionDuration: inlineControlMotion.duration,
    transitionProperty: {
      default: "background-color, border-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "var(--radio-size)",
    "::after": {
      content: '""',
      inset: `calc((${targetSize.minimum} - var(--radio-size)) / -2 - ${inlineControlLengths.border})`,
      position: "absolute",
    },
  },
  icon: {
    alignItems: "center",
    color: "var(--radio-icon-color)",
    display: "flex",
    inset: "calc((var(--radio-size) - var(--radio-icon-size)) / 2)",
    justifyContent: "center",
    opacity: "var(--radio-icon-opacity)",
    pointerEvents: "none",
    position: "absolute",
    transform: "var(--radio-icon-transform)",
    transitionDuration: inlineControlMotion.iconDuration,
    transitionProperty: {
      default: "opacity, transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  labelWrapper: {
    display: "flex",
    flexDirection: "column",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--radio-label-size)",
    lineHeight: "var(--radio-line-height)",
    minWidth: 0,
    paddingInlineEnd: {
      default: "var(--radio-gap-end)",
      ":empty": 0,
    },
    paddingInlineStart: {
      default: "var(--radio-gap-start)",
      ":empty": 0,
    },
    rowGap: "0.25rem",
  },
  label: {
    color: tokens["--osechi-color-text"],
    cursor: "var(--radio-cursor)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    marginInlineEnd: "calc(var(--radio-gap-end) * -1)",
    marginInlineStart: "calc(var(--radio-gap-start) * -1)",
    opacity: "var(--radio-opacity)",
    overflowWrap: "break-word",
    paddingInlineEnd: "var(--radio-gap-end)",
    paddingInlineStart: "var(--radio-gap-start)",
    userSelect: "none",
  },
});

const rings = stylex.create({
  always: {
    outlineWidth: {
      default: "0px",
      ":focus": focusRing.width,
      "[data-with-error-styles]:user-invalid": {
        default: inlineControlLengths.border,
        ":focus": focusRing.width,
      },
      "[data-with-error-styles][data-error]": {
        default: inlineControlLengths.border,
        ":focus": focusRing.width,
      },
    },
  },
  never: {
    outlineWidth: {
      default: "0px",
      "[data-with-error-styles]:user-invalid": inlineControlLengths.border,
      "[data-with-error-styles][data-error]": inlineControlLengths.border,
    },
  },
});

export type RadioProps = ElementProps<
  "input",
  typeof styles,
  ColorProps<RadioVariant> & {
    /** What the `Radio.Group` around it asks for when it is chosen, and what a form sends as text, `"on"` unless given. */
    value?: RadioValue;
    /** The side of the circle, from `xs` to `xl`, a number of pixels or any CSS length, `sm` unless given; the text of the label and of the messages grows with it. In a `Radio.Group`, the group's unless given. */
    size?: VariableProp<typeof radioVariables, "radio-size", RadioSize>;
    /** A full circle unless given, whatever the theme's `defaultRadius` is. */
    radius?: VariableProp<typeof radioVariables, "radio-radius">;
    /** The colour of the icon, over the one of the variant and of `autoContrast`. */
    iconColor?: VariableProp<typeof radioVariables, "radio-icon-color", OsechiColor>;
    /** The component that draws the icon of a chosen radio, in place of the dot. */
    icon?: RadioIconComponent;
    /** A `<label>` beside the radio. A press on it is a press on the radio. */
    label?: JSX.Element;
    labelPosition?: "left" | "right";
    /** Shown under the label, and named in the input's `aria-describedby`. */
    description?: JSX.Element;
    /** Marks the input as invalid. Anything but `true` also shows under the description, and is named in the input's `aria-describedby`. */
    error?: JSX.Element;
    /** Whether an `error`, or a value the browser finds invalid once the user has changed it or tried to submit the form, draws the radio in the error colour. */
    withErrorStyles?: boolean;
    /** Whether the radio is chosen. A press the app does not take is undone after the event, and every radio of the same `name` goes back to its own `checked`. In a `Radio.Group` the group's value decides instead. */
    checked?: boolean;
    /** Whether the radio is chosen at the start when no `checked` is given. A reset of the form brings it back; with `checked`, or in a `Radio.Group`, a reset leaves the radio as the app or the group has it. */
    defaultChecked?: boolean;
    /** Keeps the user from choosing the radio, which still takes focus. */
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
const valueInAForm = (value: RadioProps["value"]) => value ?? "on";
const unlistedVariant = "filled";
const defaults = defaultsOf<RadioProps>(radioVariables)({
  labelPosition: "right",
  variant: unlistedVariant,
  withErrorStyles: true,
});

export function Radio(rawProps: RadioProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const group = useRadioGroup();
  const field = createInlineField(props);
  const size = () => props.size ?? group?.size() ?? undefined;
  const groupValue = () => valueInAForm(props.value);
  const disabled = () => props.disabled === true || group?.disabled() === true;
  const held = () => group?.has(groupValue()) ?? props.checked ?? undefined;
  const { ref, showAfterTheEvent } = createHeldChecked(held);
  const { root, part } = createParts(radioVariables, styles, props, {
    control: "radio",
    ring: rings,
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
      "label",
      "labelPosition",
      "readOnly",
      "readonly",
      "rootRef",
      "size",
      "type",
      "value",
      "withErrorStyles",
      "wrapperProps",
    ],
    variables: {
      "radio-icon-color": "iconColor",
      "radio-label-size": size,
      "radio-radius": "radius",
      "radio-size": () => (isNamedSize(size()) ? undefined : size()),
    },
    mod: () => [sizeMod(size()), { checked: held() === true, labelPosition: props.labelPosition }],
    color: { variants: radioVariants, default: unlistedVariant } satisfies ColorOption,
  });
  const radio = part("radio");
  const wrapped = wrappedRoot(root, props, () => props.wrapperProps);
  const handleClick = (event: MouseEvent) => {
    if (props.readOnly) event.preventDefault();
    callHandler(props.onClick, event);
  };
  const handleChange = (event: Event & { currentTarget: HTMLInputElement }) => {
    const onChange = props.onChange;
    showEveryRadioAgain(event.currentTarget);
    group?.press(groupValue());
    callHandler(onChange, event);
  };
  return (
    <div {...root} inert={props.inert} {...wrapped}>
      <div {...part("body")}>
        <div {...part("inner")} data-label-position={props.labelPosition}>
          <input
            type="radio"
            {...radio}
            ref={(element) => {
              ref(element);
              showsItsStateAgain.set(element, showAfterTheEvent);
            }}
            id={field.id()}
            aria-describedby={field.describedBy()}
            data-error={field.isInvalid() ? "" : undefined}
            data-with-error-styles={props.withErrorStyles ? "" : undefined}
            defaultChecked={held() ?? props.defaultChecked}
            disabled={disabled()}
            name={props.name ?? group?.name()}
            onChange={handleChange}
            onClick={handleClick}
            readonly={props.readOnly}
            value={
              props.value === undefined || props.value === null ? undefined : String(props.value)
            }
          />
          <span {...part("icon")}>
            <RadioDot icon={props.icon} />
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
            carrier={carrierOf("Radio", props, theme, { passesUnstyled: true })}
          />
        </div>
      </div>
    </div>
  );
}

Radio.Group = RadioGroup;
Radio.Card = RadioCard;
Radio.Indicator = RadioIndicator;
Radio.classes = {
  root: stableClass("Radio", "root"),
  body: stableClass("Radio", "body"),
  inner: stableClass("Radio", "inner"),
  radio: stableClass("Radio", "radio"),
  icon: stableClass("Radio", "icon"),
  labelWrapper: stableClass("Radio", "labelWrapper"),
  label: stableClass("Radio", "label"),
  description: stableClass("Radio", "description"),
  error: stableClass("Radio", "error"),
};
Radio.extend = extend<RadioProps>;
Radio.withProps = withProps(Radio);
