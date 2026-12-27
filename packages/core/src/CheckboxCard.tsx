import * as stylex from "@stylexjs/stylex";
import { createShownValue } from "#/src/shown-value.ts";
import { createAskedValue } from "#/src/asked-value.ts";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import { CheckboxCardContext, useCheckboxGroup } from "#/src/checkbox-context.ts";
import { inlineControlLengths } from "#/src/inline-control.stylex.ts";
import type { CheckboxValue } from "#/src/checkbox-types.ts";
import { checkboxCardVariables } from "#/src/CheckboxCard.variables.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--card-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-md"]})`,
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: "transparent",
    borderColor: tokens["--osechi-color-border"],
    borderRadius: "var(--card-radius)",
    borderStyle: {
      default: "none",
      "[data-with-border]": "solid",
    },
    borderWidth: inlineControlLengths.border,
    boxSizing: "border-box",
    color: "inherit",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
    },
    display: "block",
    font: "inherit",
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    padding: 0,
    textAlign: "start",
    touchAction: "manipulation",
    width: "100%",
  },
});

export type CheckboxCardProps = ElementProps<
  "button",
  typeof styles,
  {
    /** Whether the card is checked, over the value of the `Checkbox.Group` around it. The card shows it, and changes only when it does. */
    checked?: boolean;
    /** Whether the card is checked at the start when neither `checked` nor a `Checkbox.Group` says. A reset of the form does not bring it back. */
    defaultChecked?: boolean;
    /** Called with the state a press asks for. In a read-only `Checkbox.Group`, or a full one that does not hold the card's value, it is called too, though the group keeps its value. */
    onChange?: (checked: boolean) => void;
    /** Shows the card as partly checked, over `checked`. A press still asks for the opposite of `checked`. */
    indeterminate?: boolean;
    withBorder?: boolean;
    /** The theme's `defaultRadius` unless given, or the `md` radius when the theme has none. */
    radius?: VariableProp<typeof checkboxCardVariables, "card-radius">;
    /** What the card adds to the value of the `Checkbox.Group` around it. A card with none adds nothing. */
    value?: Exclude<CheckboxValue, boolean>;
    type?: never;
  }
>;

const defaults = defaultsOf<CheckboxCardProps>(checkboxCardVariables)({
  withBorder: true,
});

export function CheckboxCard(rawProps: CheckboxCardProps) {
  const props = withDefaults(defaults, rawProps);
  const group = useCheckboxGroup();
  const [checked, setChecked] = createShownValue<boolean>({
    value: () => props.checked ?? group?.has(props.value),
    defaultValue: () => props.defaultChecked ?? undefined,
    finalValue: false,
    onChange: (next) => props.onChange?.(next),
  });
  const asked = createAskedValue(checked, setChecked);
  const { root } = createParts(checkboxCardVariables, styles, props, {
    keep: [
      "checked",
      "children",
      "defaultChecked",
      "indeterminate",
      "onChange",
      "type",
      "value",
      "withBorder",
    ],
    variables: { "card-radius": "radius" },
    mod: () => ({
      checked: checked(),
      indeterminate: props.indeterminate === true,
      withBorder: props.withBorder,
    }),
  });
  const handleClick = (event: MouseEvent) => {
    const value = props.value;
    const next = !asked.now();
    callHandler(props.onClick, event);
    if (value !== undefined) group?.press(value);
    asked.ask(next);
  };
  return (
    <button
      {...root}
      {...buttonAttributes({ component: "button" }, undefined)}
      role="checkbox"
      aria-checked={props.indeterminate ? "mixed" : checked() ? "true" : "false"}
      onClick={handleClick}
    >
      <CheckboxCardContext value={{ checked, indeterminate: () => props.indeterminate }}>
        {props.children}
      </CheckboxCardContext>
    </button>
  );
}

CheckboxCard.classes = { root: stableClass("CheckboxCard", "root") };
CheckboxCard.extend = extend<CheckboxCardProps>;
CheckboxCard.withProps = withProps(CheckboxCard);
