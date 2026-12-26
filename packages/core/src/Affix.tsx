import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { affixVariables } from "#/src/Affix.variables.ts";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { PortalProps } from "#/src/portal.tsx";
import { stableClass } from "#/src/stable-class.ts";
import type { Spacing, VariableProp } from "#/src/style-props.ts";

const styles = stylex.create({
  root: {
    "--affix-bottom": "auto",
    "--affix-left": "auto",
    "--affix-right": "auto",
    "--affix-top": "auto",
    "--affix-z-index": "200",
    bottom: "var(--affix-bottom)",
    insetInlineEnd: "var(--affix-right)",
    insetInlineStart: "var(--affix-left)",
    position: "fixed",
    top: "var(--affix-top)",
    zIndex: "var(--affix-z-index)",
  },
});

type AffixPosition = { readonly [Side in "top" | "left" | "bottom" | "right"]?: Spacing };

export type AffixProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The distance of the root from each side of the viewport: a key of the `spacing` scale, a number of pixels or any CSS length. `{ bottom: 0, right: 0 }` unless given. A side left out is not set, and two opposite sides stretch the root. In a page written right to left, `left` is the right edge and `right` the left one. */
    position?: AffixPosition;
    /** `--affix-z-index` on the root, 200 unless given. */
    zIndex?: VariableProp<typeof affixVariables, "affix-z-index", number | string>;
    /** Renders the root in a `Portal`, `true` unless given. The server writes nothing of it, and the browser adds it once the page runs. `false` renders it where it is written, also on the server. */
    withinPortal?: boolean;
    /** The props of the `Portal` that the root renders in while `withinPortal` is on. */
    portalProps?: Omit<PortalProps, "children">;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<AffixProps>(affixVariables)({ withinPortal: true });
const defaultPosition: AffixPosition = { bottom: 0, right: 0 };

export function Affix(rawProps: AffixProps) {
  const props = withDefaults(defaults, rawProps);
  const position = () => props.position ?? defaultPosition;
  const { root } = createParts(affixVariables, styles, props, {
    keep: ["children", "position", "portalProps", "withinPortal"],
    variables: {
      "affix-z-index": "zIndex",
      "affix-top": () => position().top,
      "affix-left": () => position().left,
      "affix-bottom": () => position().bottom,
      "affix-right": () => position().right,
    },
  });
  return (
    <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
      <div {...root}>{props.children}</div>
    </OptionalPortal>
  );
}

Affix.classes = { root: stableClass("Affix", "root") };
Affix.extend = extend<AffixProps>;
Affix.withProps = withProps(Affix);
