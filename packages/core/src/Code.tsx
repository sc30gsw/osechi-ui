import * as stylex from "@stylexjs/stylex";
import { CodeRoot } from "#/src/code-root.tsx";
import { codeVariables } from "#/src/Code.variables.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { codeTextOn } from "#/src/mark-colors.ts";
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
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--code-bg": `var(--osechi-color-surface-muted, ${tokens["--osechi-color-default"]})`,
    "--code-color": tokens["--osechi-color-text"],
    backgroundColor: "var(--code-bg)",
    borderRadius: {
      default: tokens["--osechi-radius-md"],
      "[data-block]": tokens["--osechi-radius-xl"],
    },
    boxSizing: "border-box",
    color: "var(--code-color)",
    fontFamily: tokens["--osechi-font-family-monospace"],
    fontSize: tokens["--osechi-font-size-sm"],
    lineHeight: { default: "calc(1.25 / 0.875)", "[data-block]": 1.625 },
    margin: 0,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    overflow: "auto",
    paddingBlock: { default: "0.125rem", "[data-block]": tokens["--osechi-spacing-md"] },
    paddingInline: { default: "0.375rem", "[data-block]": tokens["--osechi-spacing-md"] },
  },
});

export type CodeProps = ElementProps<
  "code",
  typeof styles,
  {
    /** The background: a palette, a palette's shade or any CSS colour. The text keeps its colour, so give `c` as well when the background is dark or strong; only `monochrome`, its shades and a primary or virtual colour that points at it bring black or white text, by the theme's `luminanceThreshold`. */
    color?: OsechiColor;
    /** Renders a `pre`, which keeps the line breaks and scrolls when a line is wider than it. Switching it replaces the element. Not every browser scrolls it with the keyboard unless it takes focus: give it `tabindex={0}` when its lines can be too wide. */
    block?: boolean;
  }
>;

const defaults = defaultsOf<CodeProps>(codeVariables)({});

const rootVariables = rootVariablesOf(codeVariables, defaults, {
  variables: {
    "code-bg": "color",
    "code-color": ({ color }, theme) => codeTextOn(color, theme),
  },
});

export function Code(rawProps: CodeProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(codeVariables, styles, props, {
    keep: ["block"],
    ...rootVariables,
    mod: () => ({ block: props.block }),
  });
  return <CodeRoot block={props.block} root={root} />;
}

Code.classes = { root: stableClass("Code", "root") };
Code.varsResolver = varsResolverOf(codeVariables, defaults, rootVariables);
Code.extend = extend<CodeProps>;
Code.withProps = withProps(Code);
