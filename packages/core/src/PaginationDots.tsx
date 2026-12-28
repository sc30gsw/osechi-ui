import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { usePagination } from "#/src/pagination-context.ts";
import { DotsGlyph } from "#/src/pagination-glyphs.tsx";
import { paginationLook } from "#/src/pagination-look.stylex.ts";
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
    color: {
      default: tokens["--osechi-color-gray-8"],
      ":has(> [data-dots])": tokens["--osechi-color-muted"],
    },
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: paginationLook.iconSize,
    height: paginationLook.controlSize,
    justifyContent: "center",
    lineHeight: 1,
    minWidth: paginationLook.controlSize,
    pointerEvents: "none",
  },
});

export type PaginationDotsProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Drawn in place of the default icon. */
    icon?: JSX.Element;
    children?: never;
  }
>;

const defaults = defaultsOf<PaginationDotsProps>("PaginationDots")({});

export function PaginationDots(rawProps: PaginationDotsProps) {
  const props = withDefaults(defaults, rawProps);
  const context = usePagination("Pagination.Dots");
  const icon = children(() => props.icon);
  const { root } = createParts("PaginationDots", styles, props, {
    keep: ["children", "icon"],
    fallback: { "aria-hidden": () => "true" },
    carried: context.carried({ root: "dots" }),
  });
  return (
    <div {...root}>
      <Show when={rendersSomething(icon())} fallback={<DotsGlyph />}>
        {icon()}
      </Show>
    </div>
  );
}

PaginationDots.classes = { root: stableClass("PaginationDots", "root") };
PaginationDots.extend = extend<PaginationDotsProps>;
PaginationDots.withProps = withProps(PaginationDots);
