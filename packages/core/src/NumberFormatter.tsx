import * as stylex from "@stylexjs/stylex";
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
    /** The number to show, as a number or as text. Text keeps every digit of a number too long for a JavaScript number. With no value nothing renders. */
    value?: number | string;
    /** Shows the minus sign of a negative number. */
    allowNegative?: boolean;
    /** The most digits after the decimal separator. A longer number is rounded to it. */
    decimalScale?: number;
    /** The text between the whole part and the decimals. It cannot be the same as `thousandSeparator`. */
    decimalSeparator?: string;
    /** Fills the decimals with zeros up to `decimalScale`. */
    fixedDecimalScale?: boolean;
    /** The text before the number, after its minus sign. */
    prefix?: string;
    /** The text after the number. */
    suffix?: string;
    /** How many digits `thousandSeparator` parts: 3 in `thousand`, 3 and then 2 in `lakh`, 4 in `wan`, and none in `none`. */
    thousandsGroupStyle?: ThousandsGroupStyle;
    /** The text between groups of digits, and `,` when it is `true`. Digits are not grouped unless it is given. */
    thousandSeparator?: string | boolean;
    /** Takes none: the text is `value`. */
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
  return (
    <>
      {props.value === undefined ? undefined : (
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
      )}
    </>
  );
}

NumberFormatter.classes = { root: stableClass("NumberFormatter", "root") };
NumberFormatter.extend = extend<NumberFormatterProps>;
NumberFormatter.withProps = withProps(NumberFormatter);
