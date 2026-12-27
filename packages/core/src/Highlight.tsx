import type { JSX, ValidComponent } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createMemo } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import { HighlightMarks } from "#/src/highlight-marks.tsx";
import { highlightPieces, type HighlightTerm } from "#/src/highlight-pieces.ts";
import { defaultMarkColor } from "#/src/mark-colors.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClassesLike } from "#/src/stable-class.ts";
import type { StyleValue } from "#/src/styles-api.ts";
import { Text, type TextProps } from "#/src/Text.tsx";

const styles = stylex.create({
  root: {},
});

export type HighlightProps<T extends ValidComponent = "p"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** The text to search. It is a string, so join its parts in one template literal. */
    children: string;
    /** What to mark in the text: a string, a list of strings, or a list of terms that each may have a `color`. The longest one wins where several match from the same place. A blank one marks nothing. */
    highlight: string | readonly string[] | readonly HighlightTerm[];
    /** The colour behind each match whose term has none: a palette, a palette's shade or any CSS colour, as on `Mark`. */
    color?: OsechiColor;
    /** The `style` of each `mark`: an object, a string, a list, or a function that receives the theme. */
    highlightStyles?: StyleValue;
    /** Marks a match only where it is a whole word, so `the` leaves `there` alone. */
    wholeWord?: boolean;
    /** Finds `Cafe` for `cafe`. */
    caseInsensitive?: boolean;
    /** Finds `café` for `cafe`. */
    accentInsensitive?: boolean;
    size?: TextProps["size"];
    lineClamp?: TextProps["lineClamp"];
    truncate?: TextProps["truncate"];
    inline?: TextProps["inline"];
    inherit?: TextProps["inherit"];
    variant?: TextProps["variant"];
    gradient?: TextProps["gradient"];
    span?: TextProps["span"];
    textWrap?: TextProps["textWrap"];
  }
>;

const defaults = defaultsOf<HighlightProps>("Highlight")({
  accentInsensitive: true,
  caseInsensitive: true,
  color: defaultMarkColor,
  wholeWord: false,
});

function termsOf(highlight: HighlightProps["highlight"]): readonly HighlightTerm[] {
  const given = typeof highlight === "string" ? [highlight] : highlight;
  return given.map((term) => (typeof term === "string" ? { text: term } : term));
}

function textOf(children: unknown): string {
  return typeof children === "number" || typeof children === "string" ? String(children) : "";
}

export function Highlight<T extends ValidComponent = "p">(props: HighlightProps<T>): JSX.Element;
export function Highlight(props: HighlightProps): JSX.Element;
export function Highlight(rawProps: HighlightProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Highlight", styles, props, {
    keep: [
      "accentInsensitive",
      "caseInsensitive",
      "children",
      "color",
      "highlight",
      "highlightStyles",
      "wholeWord",
    ],
    wraps: Object.keys(Text.classes),
  });
  const pieces = createMemo(() =>
    highlightPieces(textOf(props.children), termsOf(props.highlight), {
      accentInsensitive: props.accentInsensitive,
      caseInsensitive: props.caseInsensitive,
      wholeWord: props.wholeWord,
    }),
  );
  return (
    <Text
      {...root}
      component={props.component}
      renderRoot={props.renderRoot}
      size={props.size}
      variant={props.variant}
    >
      <HighlightMarks
        pieces={pieces()}
        color={props.color}
        styles={props.highlightStyles}
        unstyled={props.unstyled}
      />
    </Text>
  );
}

Highlight.classes = stableClassesLike("Highlight", Text.classes);
Highlight.extend = extend<HighlightProps>;
const generic: <T extends ValidComponent = "p">(props: HighlightProps<T>) => JSX.Element =
  Highlight;
Highlight.withProps = withProps(generic);
