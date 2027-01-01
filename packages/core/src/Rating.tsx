import * as stylex from "@stylexjs/stylex";
import { createUniqueId, Repeat, Show, untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { createRating } from "#/src/create-rating.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { RatingRadio } from "#/src/rating-radio.tsx";
import { partsOf, ratingAt } from "#/src/rating-scale.ts";
import { RatingSymbol, type RatingSymbolGiven } from "#/src/rating-symbol.tsx";
import { ratingVariables } from "#/src/Rating.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";

type RatingSize = "xs" | "sm" | "md" | "lg" | "xl";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";
const finger = "@media (pointer: coarse)";
const takesAPress = ":has(> input)";
const isPressed = ":has(> :enabled:active)";
const isInADisabledFieldset = ":has(:disabled)";

const styles = stylex.create({
  root: {
    "--rating-color": "var(--osechic-shade-filled)",
    "--rating-size": {
      default: "1.125rem",
      '[data-size="xs"]': "0.875rem",
      '[data-size="md"]': "1.25rem",
      '[data-size="lg"]': "1.75rem",
      '[data-size="xl"]': "2rem",
    },
    display: "flex",
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
      [isInADisabledFieldset]: statuses.disabledOpacity,
    },
    maxWidth: { default: null, [finger]: "100%" },
    touchAction: "manipulation",
    userSelect: "none",
    width: "max-content",
  },
  symbolGroup: {
    "--rating-outline": { default: "none", ":has(> :focus-visible)": "solid" },
    "--rating-opacity": { default: 1, [isPressed]: 0.7 },
    "--rating-scale": {
      default: 1,
      "[data-active]": {
        default: 1.1,
        [isPressed]: { default: 0.9, [reducedMotion]: 1 },
        [reducedMotion]: 1,
      },
      [isPressed]: { default: 0.9, [reducedMotion]: 1 },
    },
    alignItems: "center",
    borderRadius: tokens["--osechi-radius-sm"],
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    justifyItems: "center",
    minHeight: {
      default: targetSize.minimum,
      [takesAPress]: { default: null, [finger]: "2.75rem" },
    },
    minWidth: {
      default: targetSize.minimum,
      [takesAPress]: {
        default: null,
        [finger]: `max(${targetSize.minimum}, var(--rating-size))`,
      },
    },
    position: "relative",
    "::before": {
      content: { default: null, [takesAPress]: { default: null, [finger]: "''" } },
      gridArea: "1 / 1",
      width: "2.25rem",
    },
    "::after": {
      borderRadius: "inherit",
      content: "''",
      inset: 0,
      outlineColor: focusRing.color,
      outlineOffset: focusRing.flush,
      outlineStyle: "var(--rating-outline)",
      outlineWidth: focusRing.width,
      pointerEvents: "none",
      position: "absolute",
    },
  },
  input: {
    WebkitTapHighlightColor: "transparent",
    cursor: { default: tokens["--osechi-cursor-type"], ":disabled": "not-allowed" },
    height: "100%",
    insetBlockStart: 0,
    insetInlineStart: "var(--rating-part-start)",
    margin: 0,
    opacity: 0,
    pointerEvents: { default: "auto", '[value="0"]': "none" },
    position: "absolute",
    width: "var(--rating-part-width)",
    zIndex: 1,
  },
  label: {
    display: "block",
    gridArea: "1 / 1",
    opacity: "var(--rating-opacity)",
    transform: "scale(var(--rating-scale))",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "opacity, transform", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  symbolBody: {
    clipPath: {
      default: "inset(0 var(--rating-hidden) 0 0)",
      [`:where(${writingDirection.rightToLeft})`]: "inset(0 0 0 var(--rating-hidden))",
    },
  },
  starSymbol: {
    display: "block",
    fill: {
      default: "transparent",
      "[data-filled]": "var(--rating-color)",
      [forcedColors]: { default: "Canvas", "[data-filled]": "CanvasText" },
    },
    height: "var(--rating-size)",
    stroke: {
      default: tokens["--osechi-color-muted"],
      "[data-filled]": { default: "var(--rating-color)", [forcedColors]: "CanvasText" },
      [forcedColors]: "CanvasText",
    },
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "fill, stroke", [reducedMotion]: "none" },
    width: "var(--rating-size)",
  },
});

export type RatingProps = ElementProps<
  "div",
  typeof styles,
  {
    children?: never;
    /** The rating, shown to the nearest part of a star that `fractions` gives. While it is given, the app keeps it and `onChange` asks for each change. */
    value?: number;
    /** The rating at the start when no `value` is given, `0` unless given. A reset of the form brings it back. */
    defaultValue?: number;
    /** Called with the rating a press, Space or Enter asks for, also when it is the one there is. The arrow keys only show the stars of the next rating, and Space or Enter asks for it. */
    onChange?: (value: number) => void;
    /** Called with the rating a mouse or a pen comes to, and with `-1` when it leaves. */
    onHover?: (value: number) => void;
    /** How many stars there are. */
    count?: number;
    /** Into how many parts each star is split: `2` gives half stars. Anything below `1` counts as `1`. */
    fractions?: number;
    /** Makes asking for the rating there is ask for `0`. */
    allowClear?: boolean;
    /** Fills only the star of the rating, not the ones before it. */
    highlightSelectedOnly?: boolean;
    /** Drawn for a star that is not filled, in place of the star: text, or a function that makes an element from the rating of the star. An element can stand in one place only, so it takes none. */
    emptySymbol?: RatingSymbolGiven;
    /** Drawn for a filled star, in place of the star: text, or a function that makes an element from the rating of the star, or from the rating shown on a star filled in part. An element can stand in one place only, so it takes none. */
    fullSymbol?: RatingSymbolGiven;
    /** Names the radio of each rating. With `readOnly` it names the whole, from the rating there is. The number alone unless given. */
    getSymbolLabel?: (value: number) => string;
    /** The name the form sends the rating in, and what makes the radios one group. Made by the library unless given. */
    name?: string;
    /** Shows the rating as an image, with no radio to press and nothing for a form. */
    readOnly?: boolean;
    /** Keeps the user from changing the rating, and the form from sending it. */
    disabled?: boolean;
    /** The colour of a filled star. */
    color?: OsechiColor;
    /** The width and the height of a star: a step, a number of pixels or any CSS length. An own symbol wider than a star needs its width here, so that the symbols of a full row stay apart on a touch screen. */
    size?: VariableProp<typeof ratingVariables, "rating-size", RatingSize | number | (string & {})>;
  }
>;

const defaults = defaultsOf<RatingProps>(ratingVariables)({
  color: "yellow",
  count: 5,
  fractions: 1,
  size: "sm",
});

export function Rating(rawProps: RatingProps) {
  const props = withDefaults(defaults, rawProps);
  const generatedName = createUniqueId();
  const { root, part } = createParts(ratingVariables, styles, props, {
    keep: [
      "allowClear",
      "children",
      "color",
      "count",
      "defaultValue",
      "disabled",
      "emptySymbol",
      "fractions",
      "fullSymbol",
      "getSymbolLabel",
      "highlightSelectedOnly",
      "name",
      "onChange",
      "onHover",
      "onPointerLeave",
      "readOnly",
      "ref",
      "size",
      "value",
    ],
    variables: { "rating-size": () => (isNamedSize(props.size) ? undefined : props.size) },
    mod: () => [sizeMod(props.size), { disabled: props.disabled }],
    color: { filled: { color: "--rating-color" } },
  });
  const { adopt, ask, scale, value, shown, isActive, leave, eventsOf } = createRating(props);
  const tellAgent = agentRef("rating", {
    rating: value,
    scale,
    clears: () => props.allowClear === true,
    isOff: () => Boolean(props.disabled || props.readOnly),
    rate: ask,
  });
  const labelOf = (rating: number) => props.getSymbolLabel?.(rating) ?? String(rating);
  return (
    <div
      {...root}
      role={props.role ?? (props.readOnly ? "img" : "radiogroup")}
      aria-disabled={
        props["aria-disabled"] ?? (props.disabled && !props.readOnly ? "true" : undefined)
      }
      aria-label={props["aria-label"] ?? (props.readOnly ? labelOf(value()) : undefined)}
      ref={[untrack(() => props.ref) ?? [], adopt, tellAgent]}
      onPointerLeave={(event) => {
        callHandler(props.onPointerLeave, event);
        leave();
      }}
    >
      <Repeat count={scale().count}>
        {(index) => (
          <div {...part("symbolGroup")} data-active={isActive(index + 1) ? "" : undefined}>
            <Show when={!props.readOnly}>
              <Repeat count={partsOf(index + 1, scale())}>
                {(at) => (
                  <RatingRadio
                    rating={ratingAt(index + 1, at, scale())}
                    scale={scale()}
                    part={part}
                    name={props.name ?? generatedName}
                    label={labelOf(ratingAt(index + 1, at, scale()))}
                    checked={ratingAt(index + 1, at, scale()) === value()}
                    disabled={props.disabled}
                    eventsOf={eventsOf}
                  />
                )}
              </Repeat>
            </Show>
            <RatingSymbol
              rating={index + 1}
              filled={props.highlightSelectedOnly ? shown() === index + 1 : shown() >= index + 1}
              full={props.fullSymbol}
              empty={props.emptySymbol}
              readOnly={props.readOnly}
              part={part}
            />
            <Show when={shown() > index && shown() < index + 1}>
              <RatingSymbol
                rating={shown()}
                filled
                full={props.fullSymbol}
                empty={props.emptySymbol}
                readOnly={props.readOnly}
                part={part}
              />
            </Show>
          </div>
        )}
      </Repeat>
    </div>
  );
}

Rating.classes = {
  root: stableClass("Rating", "root"),
  symbolGroup: stableClass("Rating", "symbolGroup"),
  input: stableClass("Rating", "input"),
  label: stableClass("Rating", "label"),
  symbolBody: stableClass("Rating", "symbolBody"),
  starSymbol: stableClass("Rating", "starSymbol"),
};
Rating.extend = extend<RatingProps>;
Rating.withProps = withProps(Rating);
