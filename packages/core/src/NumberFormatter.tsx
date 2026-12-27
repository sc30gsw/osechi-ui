import * as stylex from "@stylexjs/stylex";
import { Show } from "solid-js";
import { formatNumber, type ThousandsGroupStyle } from "#/src/number-format.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type NumberFormatterProps = ElementProps<
  "span",
  typeof styles,
  {
    /** The number to show, as a number or as text. Text keeps every digit of a number too long for a JavaScript number, and only its digits, sign and decimals show. With no value nothing renders. */
    value?: number | string;
    /** Shows the minus sign of a negative number. */
    allowNegative?: boolean;
    /** The most digits after the decimal separator. Longer decimals are rounded to it, a half away from zero. */
    decimalScale?: number;
    /** The text between the whole part and the decimals. */
    decimalSeparator?: string;
    /** Fills the decimals with zeros up to `decimalScale`, and does nothing without it. */
    fixedDecimalScale?: boolean;
    /** The text before the number, after its minus sign. */
    prefix?: string;
    /** The text after the number. */
    suffix?: string;
    /** The size of the groups, counted from the decimals: 3 in `thousand`, 3 and then 2 in `lakh`, 4 in `wan`. `none` makes no groups. */
    thousandsGroupStyle?: ThousandsGroupStyle;
    /** The text between groups of digits. `true` writes `,`. `false`, an empty text or the same text as `decimalSeparator` makes no groups. */
    thousandSeparator?: string | boolean;
    /** Not accepted: the text comes from `value`. */
    children?: never;
  }
>;

const defaults = defaultsOf<NumberFormatterProps>("NumberFormatter")({
  allowNegative: true,
  decimalSeparator: ".",
  fixedDecimalScale: false,
  prefix: "",
  suffix: "",
  thousandSeparator: false,
  thousandsGroupStyle: "thousand",
});

function separatorOf(given: string | boolean): string {
  if (typeof given === "string") return given;
  return given ? "," : "";
}

export function NumberFormatter(rawProps: NumberFormatterProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("NumberFormatter", styles, props, {
    keep: [
      "allowNegative",
      "children",
      "decimalScale",
      "decimalSeparator",
      "fixedDecimalScale",
      "prefix",
      "suffix",
      "thousandSeparator",
      "thousandsGroupStyle",
      "value",
    ],
  });
  const isGiven = () => props.value !== undefined;
  return (
    <Show when={isGiven()}>
      <span {...root}>
        {formatNumber(props.value, {
          allowNegative: props.allowNegative,
          decimalScale: props.decimalScale,
          decimalSeparator: props.decimalSeparator,
          fixedDecimalScale: props.fixedDecimalScale,
          prefix: props.prefix,
          suffix: props.suffix,
          thousandSeparator: separatorOf(props.thousandSeparator),
          thousandsGroupStyle: props.thousandsGroupStyle,
        })}
      </span>
    </Show>
  );
}

NumberFormatter.classes = { root: stableClass("NumberFormatter", "root") };
NumberFormatter.extend = extend<NumberFormatterProps>;
NumberFormatter.withProps = withProps(NumberFormatter);
