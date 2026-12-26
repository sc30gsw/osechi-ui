import * as stylex from "@stylexjs/stylex";
import { applyRef } from "@solidjs/web";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { inlineControlLengths } from "#/src/inline-control.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { chooseByArrow } from "#/src/radio-arrows.ts";
import { RadioCardContext, useRadioGroup } from "#/src/radio-context.ts";
import type { RadioValue } from "#/src/radio-types.ts";
import { radioCardVariables } from "#/src/RadioCard.variables.ts";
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
      default: "pointer",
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

export type RadioCardProps = ElementProps<
  "button",
  typeof styles,
  {
    /** Whether the card is chosen, over the value of the `Radio.Group` around it. With neither it is not. */
    checked?: boolean;
    withBorder?: boolean;
    /** The theme's `defaultRadius` unless given, or the `md` radius when the theme has none. */
    radius?: VariableProp<typeof radioCardVariables, "card-radius">;
    /** The value a press gives the `Radio.Group` around it. A press on a card with none leaves the group's. */
    value?: Exclude<RadioValue, boolean>;
    /** The arrow keys move between the cards of one `name` in the same form, and choose. In a `Radio.Group`, the group's unless given. */
    name?: string;
    onChange?: never;
    type?: never;
  }
>;

const defaults = defaultsOf<RadioCardProps>(radioCardVariables)({
  withBorder: true,
});

export function RadioCard(rawProps: RadioCardProps) {
  const props = withDefaults(defaults, rawProps);
  const group = useRadioGroup();
  const checked = () => props.checked ?? group?.has(props.value) ?? false;
  const name = () => props.name || group?.name();
  const tabStop = group?.join({ checked, disabled: () => props.disabled === true });
  const { root } = createParts(radioCardVariables, styles, props, {
    keep: ["checked", "children", "type", "value", "withBorder"],
    variables: { "card-radius": "radius" },
    mod: () => ({
      checked: checked(),
      withBorder: props.withBorder,
    }),
  });
  const handleClick = (event: MouseEvent) => {
    const value = props.value;
    callHandler(props.onClick, event);
    if (value !== undefined) group?.press(value);
  };
  const handleKeyDown = (event: KeyboardEvent & { currentTarget: HTMLButtonElement }) => {
    callHandler(props.onKeyDown, event);
    if (!event.defaultPrevented) chooseByArrow(event);
  };
  return (
    <button
      {...root}
      {...buttonAttributes({ component: "button" }, undefined)}
      ref={(element) => {
        tabStop?.ref(element);
        if (props.ref) applyRef(props.ref as (element: HTMLButtonElement) => void, element);
      }}
      role="radio"
      aria-checked={checked() ? "true" : "false"}
      name={name()}
      tabindex={props.tabindex ?? tabStop?.tabindex()}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <RadioCardContext value={{ checked }}>{props.children}</RadioCardContext>
    </button>
  );
}

RadioCard.classes = { root: stableClass("RadioCard", "root") };
RadioCard.extend = extend<RadioCardProps>;
RadioCard.withProps = withProps(RadioCard);
