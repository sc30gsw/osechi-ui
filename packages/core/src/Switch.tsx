import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { ColorOption, OsechiColor } from "#/src/colors.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { inlineControlLengths } from "#/src/inline-control.stylex.ts";
import {
  clickUnlessReadOnly,
  createInlineField,
  inlineFieldKeys,
  valueInAForm,
  InlineFieldMessages,
  type InlineMessagePart,
} from "#/src/inline-field.tsx";
import type { InputDivProps } from "#/src/input-field-props.ts";
import { inlineControlLook } from "#/src/inline-control-look.ts";
import { unnamedSize } from "#/src/named-size.ts";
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
import { createShownChecked } from "#/src/shown-checked.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useSwitchGroup } from "#/src/switch-context.ts";
import {
  type SwitchSize,
  type SwitchValue,
  type SwitchVariant,
  switchVariants,
} from "#/src/switch-types.ts";
import { switchVariables } from "#/src/Switch.variables.ts";
import { SwitchGroup } from "#/src/SwitchGroup.tsx";
import { targetSize } from "#/src/target-size.stylex.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { wrappedRoot } from "#/src/wrapped-root.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const labelAtTheLeft = '[data-label-position="left"]';
const isOn = ":has(> * > :checked)";
const isDisabled = ":has(> * > :disabled)";
const isHovered = ":has(> * > :enabled:hover)";
const isPressed = ":has(> * > :enabled:active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";
const slide = { duration: "300ms", easing: "cubic-bezier(0.32, 0.72, 0, 1)" } as const;

const offHover = `color-mix(in oklab, var(--osechi-color-track, ${tokens["--osechi-color-default"]}) 80%, transparent)`;

const own = stylex.create({
  root: {
    "--switch-bg": {
      default: `var(--osechi-color-track, ${tokens["--osechi-color-default"]})`,
      [isHovered]: {
        default: null,
        "@media (hover: hover)": offHover,
      },
      [isPressed]: offHover,
      [isOn]: {
        default: "var(--switch-color)",
        [isHovered]: {
          default: null,
          "@media (hover: hover)": variantColors.hover,
        },
        [isPressed]: variantColors.hover,
      },
    },
    "--switch-color": variantColors.background,
    "--switch-column-of-label": {
      default: "2 / 3",
      [labelAtTheLeft]: "1 / 2",
    },
    "--switch-column-of-track": {
      default: "1 / 2",
      [labelAtTheLeft]: "2 / 3",
    },
    "--switch-columns": {
      default: "max-content auto",
      [labelAtTheLeft]: "auto max-content",
    },
    "--switch-cursor": {
      default: tokens["--osechi-cursor-type"],
      [isDisabled]: "not-allowed",
    },
    "--switch-gap-end": {
      default: "0px",
      [labelAtTheLeft]: inlineControlLengths.gap,
    },
    "--switch-gap-start": {
      default: inlineControlLengths.gap,
      [labelAtTheLeft]: "0px",
    },
    "--switch-height": {
      default: "1.25rem",
      '[data-size="xs"]': "1rem",
      '[data-size="md"]': "1.5rem",
      '[data-size="lg"]': "1.875rem",
      '[data-size="xl"]': "2.25rem",
    },
    "--switch-label-font-size": "calc(var(--switch-height) * 0.3)",
    "--switch-line-height": "max(var(--switch-height), calc(var(--switch-text-size) * 10 / 7))",
    "--switch-on-color": variantColors.color,
    "--switch-opacity": {
      default: 1,
      [isDisabled]: statuses.disabledOpacity,
    },
    "--switch-outline": {
      default: "none",
      ":has(> * > :focus-visible)": "solid",
    },
    "--switch-radius": "9999px",
    "--switch-text-size": tokens["--osechi-font-size-sm"],
    "--switch-thumb-bg": {
      default: "white",
      [isDisabled]: `color-mix(in oklab, ${tokens["--osechi-color-text"]} 20%, transparent)`,
      [isOn]: {
        default: "var(--switch-on-color)",
        [isDisabled]: "var(--switch-on-color)",
      },
    },
    "--switch-thumb-color": {
      default: "black",
      [isOn]: "var(--switch-color)",
    },
    "--switch-thumb-opacity": {
      default: 1,
      [isOn]: {
        default: 1,
        [isDisabled]: 0.4,
      },
    },
    "--switch-thumb-shadow": {
      default: tokens["--osechi-shadow-xs"],
      [isOn]:
        "0 0 0.3125rem 0 rgb(0 0 0 / 0.02), 0 0.125rem 0.625rem 0 rgb(0 0 0 / 0.06), 0 0 0.0625rem 0 rgb(0 0 0 / 0.3)",
    },
    "--switch-thumb-size": "calc(var(--switch-height) - 2 * var(--switch-track-label-padding))",
    "--switch-thumb-start": {
      default: "var(--switch-track-label-padding)",
      [isOn]: "calc(100% - var(--switch-thumb-width) - var(--switch-track-label-padding))",
    },
    "--switch-thumb-width": "calc(var(--switch-thumb-size) * 1.375)",
    "--switch-track-color": {
      default: tokens["--osechi-color-text"],
      [isOn]: "var(--switch-on-color)",
    },
    "--switch-track-label-end": {
      default: "0px",
      [isOn]: "calc(var(--switch-thumb-width) + var(--switch-track-label-padding))",
    },
    "--switch-track-label-padding": "0.125rem",
    "--switch-track-label-start": {
      default: "calc(var(--switch-thumb-width) + var(--switch-track-label-padding))",
      [isOn]: "0px",
    },
    "--switch-width": "calc(var(--switch-height) * 2)",
    WebkitTapHighlightColor: "transparent",
  },
  body: {
    display: "grid",
    gridTemplateColumns: "var(--switch-columns)",
    justifyContent: "start",
    paddingBlock: `max(0px, calc((${targetSize.minimum} - var(--switch-line-height)) / 2))`,
    position: "relative",
  },
  input: {
    cursor: "var(--switch-cursor)",
    gridColumn: "var(--switch-column-of-track)",
    gridRowStart: 1,
    height: `max(var(--switch-line-height), ${targetSize.minimum})`,
    insetBlockStart: `min(0px, calc((var(--switch-line-height) - ${targetSize.minimum}) / 2))`,
    insetInlineStart: 0,
    margin: 0,
    opacity: 0,
    padding: 0,
    position: "absolute",
    width: "100%",
  },
  track: {
    alignItems: "center",
    backgroundColor: "var(--switch-bg)",
    borderColor: "transparent",
    borderRadius: "var(--switch-radius)",
    borderStyle: "solid",
    borderWidth: {
      default: 0,
      [forcedColors]: "0.0625rem",
    },
    boxSizing: "border-box",
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--switch-label-font-size)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    gridColumn: "var(--switch-column-of-track)",
    gridRowStart: 1,
    height: "var(--switch-height)",
    lineHeight: 1,
    marginBlock: "calc((var(--switch-line-height) - var(--switch-height)) / 2)",
    minWidth: "var(--switch-width)",
    opacity: "var(--switch-opacity)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: "var(--switch-outline)",
    outlineWidth: focusRing.width,
    overflow: "hidden",
    pointerEvents: "none",
    position: "relative",
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "background-color",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
    width: {
      default: null,
      "[data-without-labels]": "var(--switch-width)",
    },
  },
  thumb: {
    alignItems: "center",
    backgroundColor: {
      default: "var(--switch-thumb-bg)",
      [forcedColors]: "CanvasText",
    },
    borderRadius: "var(--switch-radius)",
    boxShadow: "var(--switch-thumb-shadow)",
    color: "var(--switch-thumb-color)",
    display: "flex",
    height: "var(--switch-thumb-size)",
    insetBlock: 0,
    insetInlineStart: "var(--switch-thumb-start)",
    justifyContent: "center",
    marginBlock: "auto",
    opacity: "var(--switch-thumb-opacity)",
    position: "absolute",
    transitionDuration: slide.duration,
    transitionProperty: {
      default: "inset-inline-start, background-color",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: slide.easing,
    width: "var(--switch-thumb-width)",
    "::before": {
      backgroundColor: {
        default: "var(--switch-bg)",
        [forcedColors]: "Canvas",
      },
      borderRadius: "50%",
      content: {
        default: null,
        "[data-with-thumb-indicator]": '""',
      },
      height: "calc(var(--switch-thumb-size) * 0.4)",
      width: "calc(var(--switch-thumb-size) * 0.4)",
    },
  },
  trackLabel: {
    boxSizing: "border-box",
    color: "var(--switch-track-color)",
    display: "grid",
    flexGrow: 1,
    marginInlineEnd: "var(--switch-track-label-end)",
    marginInlineStart: "var(--switch-track-label-start)",
    minWidth: 0,
    paddingInline: "var(--switch-track-label-padding)",
    placeContent: "center",
    transitionDuration: slide.duration,
    transitionProperty: {
      default: "margin",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: slide.easing,
    whiteSpace: "nowrap",
  },
  labelWrapper: {
    fontSize: "var(--switch-text-size)",
    gridColumn: "var(--switch-column-of-label)",
    gridRowStart: 1,
    lineHeight: "var(--switch-line-height)",
    paddingInlineEnd: {
      default: "var(--switch-gap-end)",
      ":empty": 0,
    },
    paddingInlineStart: {
      default: "var(--switch-gap-start)",
      ":empty": 0,
    },
  },
  label: {
    cursor: "var(--switch-cursor)",
    marginInlineEnd: "calc(var(--switch-gap-end) * -1)",
    marginInlineStart: "calc(var(--switch-gap-start) * -1)",
    opacity: "var(--switch-opacity)",
    paddingInlineEnd: "var(--switch-gap-end)",
    paddingInlineStart: "var(--switch-gap-start)",
  },
});

const styles = withSharedLook(inlineControlLook, own);

export type SwitchProps = ElementProps<
  "input",
  typeof styles,
  {
    /** What the `Switch.Group` around it adds when it is turned on, and what a form sends as text, `"on"` unless given. */
    value?: SwitchValue;
    /** The colour of the track while the switch is on, the theme's primary one unless given. */
    color?: OsechiColor;
    /** The theme's `autoContrast` unless given. On, the thumb and `onLabel` take the colour that meets its contrast on the track while the switch is on: a palette's own text, or black or white for a shade or any other colour. `false` makes them the theme's white. */
    autoContrast?: boolean;
    variant?: SwitchVariant;
    /** The height of the track, from `xs` to `xl`, a number of pixels or any CSS length, `sm` unless given. The track is at least twice as wide, and the text of the label and of the messages grows with it. In a `Switch.Group`, the group's unless given. */
    size?: VariableProp<typeof switchVariables, "switch-height", SwitchSize>;
    /** Rounds the track and the thumb. Both are fully round unless given, whatever the theme's `defaultRadius` is. */
    radius?: VariableProp<typeof switchVariables, "switch-radius">;
    /** Shown inside the track while the switch is on. Assistive technology does not read it. */
    onLabel?: JSX.Element;
    /** Shown inside the track while the switch is off. Assistive technology does not read it. */
    offLabel?: JSX.Element;
    /** Shown inside the thumb. Assistive technology does not read it. */
    thumbIcon?: JSX.Element;
    /** Draws a dot in the colour of the track inside the thumb. A `thumbIcon` takes its place. */
    withThumbIndicator?: boolean;
    /** A `<label>` beside the switch. A press on it is a press on the switch. */
    label?: JSX.Element;
    labelPosition?: "left" | "right";
    /** Shown under the label, and named in the input's `aria-describedby`. */
    description?: JSX.Element;
    /** Marks the input as invalid. Anything but `true` also shows under the description, and is named in the input's `aria-describedby`. */
    error?: JSX.Element;
    /** Whether the switch is on. A press the app does not take is undone after the event, so a handler of an element around it still reads the new state. In a `Switch.Group` the group's value decides instead. */
    checked?: boolean;
    /** Whether the switch is on at the start when no `checked` is given. A reset of the form brings it back; with `checked`, or in a `Switch.Group`, a reset leaves the switch as the app or the group has it. */
    defaultChecked?: boolean;
    /** Keeps the user from changing the switch, which still takes focus. */
    readOnly?: boolean;
    readonly?: never;
    type?: never;
    role?: never;
    children?: never;
    disabled?: boolean;
    /** The props of the root's `<div>`, over `attributes.root` and what the component writes there. Its `class` joins the root's, and its `style` sits over `style`. */
    wrapperProps?: InputDivProps;
    rootRef?: (element: HTMLDivElement) => void;
  },
  InlineMessagePart
>;

const unlistedVariant = "filled";
const isFixed = (key: PropertyKey) => key === "type" || key === "role";
const defaults = defaultsOf<SwitchProps>(switchVariables)({
  labelPosition: "right",
  variant: unlistedVariant,
  withThumbIndicator: false,
});

const rootVariables = rootVariablesOf(switchVariables, defaults, {
  variables: {
    "switch-height": ({ size }) => unnamedSize(size),
    "switch-radius": "radius",
    "switch-text-size": "size",
  },
  color: {
    variants: switchVariants,
    default: unlistedVariant,
    paints: { "--switch-color": "background", "--switch-on-color": "color" },
  } satisfies ColorOption,
});

export function Switch(rawProps: SwitchProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const group = useSwitchGroup();
  const field = createInlineField(props);
  const size = () => props.size ?? group?.size() ?? undefined;
  const value = () => valueInAForm(props.value);
  const disabled = () => props.disabled === true || group?.locks(value()) === true;
  const held = () => group?.has(value()) ?? props.checked ?? undefined;
  const { ref, shown, showAfterTheEvent } = createShownChecked(
    held,
    () => props.defaultChecked,
    () => props.readOnly,
  );
  const tellAgent = agentRef("check", { component: "switch", held });
  const { root, part } = createParts(switchVariables, styles, props, {
    control: "input",
    owns: isFixed,
    fallback: {
      "aria-invalid": () => (field.isInvalid() ? ("true" as const) : undefined),
    },
    keep: [
      ...inlineFieldKeys,
      "autoContrast",
      "color",
      "offLabel",
      "onLabel",
      "role",
      "thumbIcon",
      "value",
      "variant",
      "withThumbIndicator",
    ],
    variables: {
      ...rootVariables.variables,
      "switch-text-size": size,
      "switch-height": () => unnamedSize(size()),
    },
    color: rootVariables.color,
    mod: () => [sizeMod(size()), { checked: held() === true, labelPosition: props.labelPosition }],
  });
  const input = part("input");
  const wrapped = wrappedRoot(root, props, () => props.wrapperProps);
  const handleChange = (event: Event & { currentTarget: HTMLInputElement }) => {
    const onChange = props.onChange;
    showAfterTheEvent();
    group?.press(value());
    callHandler(onChange, event);
  };
  const flag = (given: boolean) => (given ? "" : undefined);
  const thumbIcon = children(() => props.thumbIcon);
  const onLabel = children(() => props.onLabel);
  const offLabel = children(() => props.offLabel);
  return (
    <div {...root} inert={props.inert} {...wrapped}>
      <div {...part("body")}>
        <input
          type="checkbox"
          role="switch"
          {...input}
          ref={(element) => {
            ref(element);
            tellAgent?.(element);
          }}
          id={field.id()}
          aria-describedby={field.describedBy()}
          defaultChecked={held() ?? props.defaultChecked}
          disabled={disabled()}
          onChange={handleChange}
          onClick={clickUnlessReadOnly(props)}
          readonly={props.readOnly}
          value={
            props.value === undefined || props.value === null ? undefined : String(props.value)
          }
        />
        <span
          {...part("track")}
          aria-hidden="true"
          data-error={flag(field.isInvalid())}
          data-label-position={props.labelPosition}
          data-without-labels={flag(![onLabel(), offLabel()].some(rendersSomething))}
        >
          <span
            {...part("thumb")}
            data-with-thumb-indicator={flag(
              props.withThumbIndicator === true && !rendersSomething(thumbIcon()),
            )}
          >
            {thumbIcon()}
          </span>
          <span hidden>{shown() ? offLabel() : onLabel()}</span>
          <span {...part("trackLabel")}>{shown() ? onLabel() : offLabel()}</span>
        </span>
        <div {...part("labelWrapper")} data-disabled={disabled() ? "" : undefined}>
          <Show when={rendersSomething(field.label())}>
            <label {...part("label")} for={field.id()} data-disabled={disabled() ? "" : undefined}>
              {field.label()}
            </label>
          </Show>
          <InlineFieldMessages
            field={field}
            size={size()}
            carrier={carrierOf("Switch", props, theme, { passesUnstyled: true })}
          />
        </div>
      </div>
    </div>
  );
}

Switch.Group = SwitchGroup;
Switch.classes = {
  root: stableClass("Switch", "root"),
  body: stableClass("Switch", "body"),
  input: stableClass("Switch", "input"),
  track: stableClass("Switch", "track"),
  thumb: stableClass("Switch", "thumb"),
  trackLabel: stableClass("Switch", "trackLabel"),
  labelWrapper: stableClass("Switch", "labelWrapper"),
  label: stableClass("Switch", "label"),
  description: stableClass("Switch", "description"),
  error: stableClass("Switch", "error"),
};
Switch.varsResolver = varsResolverOf(switchVariables, defaults, rootVariables);
Switch.extend = extend<SwitchProps>;
Switch.withProps = withProps(Switch);
