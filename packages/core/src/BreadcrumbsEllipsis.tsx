import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { BreadcrumbsDots } from "#/src/breadcrumbs-dots.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    justifyContent: "center",
  },
});

export type BreadcrumbsEllipsisProps = ElementProps<
  "span",
  typeof styles,
  {
    /** Drawn in place of the three dots. Hidden from assistive technology with them, unless `aria-hidden` is given, so give no link or button here: it would take focus and not be announced. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<BreadcrumbsEllipsisProps>("BreadcrumbsEllipsis")({});

export function BreadcrumbsEllipsis(rawProps: BreadcrumbsEllipsisProps) {
  const props = withDefaults(defaults, rawProps);
  const given = children(() => props.children);
  const { root } = createParts("BreadcrumbsEllipsis", styles, props, {
    keep: ["children"],
    fallback: { "aria-hidden": () => "true" },
  });
  return (
    <span {...root}>
      <Show when={rendersSomething(given())} fallback={<BreadcrumbsDots />}>
        {given()}
      </Show>
    </span>
  );
}

BreadcrumbsEllipsis.classes = { root: stableClass("BreadcrumbsEllipsis", "root") };
BreadcrumbsEllipsis.extend = extend<BreadcrumbsEllipsisProps>;
BreadcrumbsEllipsis.withProps = withProps(BreadcrumbsEllipsis);
