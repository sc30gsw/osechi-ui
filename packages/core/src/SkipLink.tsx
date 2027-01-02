import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { callHandler } from "#/src/call-handler.ts";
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
import { skipTo } from "#/src/skip-to.ts";
import { stableClass } from "#/src/stable-class.ts";
import { shrinks } from "#/src/statuses.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const unused = ":not(:focus, :active)";
const gap = tokens["--osechi-spacing-md"];
const fromTheSide = `(${gap} + max(env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)))`;

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    backgroundColor: tokens["--osechi-color-overlay"],
    borderColor: "transparent",
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]})`,
    borderStyle: "solid",
    borderWidth: "0.0625rem",
    boxShadow: tokens["--osechi-shadow-md"],
    boxSizing: "border-box",
    clipPath: { default: null, [unused]: "inset(50%)" },
    color: tokens["--osechi-color-text"],
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: 500,
    insetInlineStart: `calc${fromTheSide}`,
    lineHeight: tokens["--osechi-line-height-sm"],
    maxWidth: `calc(100% - 2 * ${fromTheSide})`,
    minHeight: targetSize.finger,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: tokens["--osechi-spacing-xs"],
    paddingInline: tokens["--osechi-spacing-md"],
    position: "fixed",
    textDecoration: "none",
    top: `calc(${gap} + env(safe-area-inset-top, 0px))`,
    touchAction: "manipulation",
    transform: {
      default: null,
      [unused]: "translateY(-100%)",
      ":active": shrinks.to97,
    },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    zIndex: 9999,
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
  },
});

export type SkipLinkProps = ElementProps<
  "a",
  typeof styles,
  {
    /** The `id` of the element that the link goes to, such as the page's `<main>`. An element that cannot take the focus gets a `tabindex` of -1 until the focus leaves it. Once the page runs, a press leaves the address of the page as it is. */
    target: string;
    /** What the link says, such as "Skip to the content". */
    children: JSX.Element;
    href?: never;
  }
>;

const defaults = defaultsOf<SkipLinkProps>("SkipLink")({});

export function SkipLink(rawProps: SkipLinkProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("SkipLink", styles, props, {
    keep: ["onClick", "target", "children"],
    isPressable: () => true,
  });
  return (
    <a
      {...root}
      href={`#${props.target}`}
      onClick={(event) => {
        callHandler(props.onClick, event);
        if (!event.defaultPrevented) skipTo(props.target, event);
      }}
    >
      {props.children}
    </a>
  );
}

SkipLink.classes = { root: stableClass("SkipLink", "root") };
SkipLink.extend = extend<SkipLinkProps>;
SkipLink.withProps = withProps(SkipLink);
