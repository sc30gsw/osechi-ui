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
import { writingDirection } from "#/src/writing-direction.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const inSafeArea = "[data-with-safe-area]";

const styles = stylex.create({
  root: {
    "--affix-bottom": "auto",
    "--affix-left": "auto",
    "--affix-right": "auto",
    "--affix-top": "auto",
    "--affix-z-index": "200",
    bottom: {
      default: "var(--affix-bottom)",
      [inSafeArea]: "calc(var(--affix-bottom) + env(safe-area-inset-bottom, 0px))",
    },
    insetInlineEnd: {
      default: "var(--affix-right)",
      [inSafeArea]: {
        default: "calc(var(--affix-right) + env(safe-area-inset-right, 0px))",
        [`:where(${writingDirection.rightToLeft})`]:
          "calc(var(--affix-right) + env(safe-area-inset-left, 0px))",
      },
    },
    insetInlineStart: {
      default: "var(--affix-left)",
      [inSafeArea]: {
        default: "calc(var(--affix-left) + env(safe-area-inset-left, 0px))",
        [`:where(${writingDirection.rightToLeft})`]:
          "calc(var(--affix-left) + env(safe-area-inset-right, 0px))",
      },
    },
    position: "fixed",
    top: {
      default: "var(--affix-top)",
      [inSafeArea]: "calc(var(--affix-top) + env(safe-area-inset-top, 0px))",
    },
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
    /** Adds the part of the screen that a notch, rounded corners or a home indicator covers to the distance from each side. The page needs `viewport-fit=cover` in its viewport `<meta>`, without which the browser reports no such part. */
    withSafeArea?: boolean;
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

const rootVariables = rootVariablesOf(affixVariables, defaults, {
  variables: {
    "affix-z-index": "zIndex",
    "affix-top": ({ position = defaultPosition }) => position.top,
    "affix-left": ({ position = defaultPosition }) => position.left,
    "affix-bottom": ({ position = defaultPosition }) => position.bottom,
    "affix-right": ({ position = defaultPosition }) => position.right,
  },
});

export function Affix(rawProps: AffixProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(affixVariables, styles, props, {
    keep: ["children", "position", "portalProps", "withSafeArea", "withinPortal"],
    ...rootVariables,
    mod: () => ({ withSafeArea: props.withSafeArea }),
  });
  return (
    <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
      <div {...root}>{props.children}</div>
    </OptionalPortal>
  );
}

Affix.classes = { root: stableClass("Affix", "root") };
Affix.varsResolver = varsResolverOf(affixVariables, defaults, rootVariables);
Affix.extend = extend<AffixProps>;
Affix.withProps = withProps(Affix);
