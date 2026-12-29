import * as stylex from "@stylexjs/stylex";
import { usePagination } from "#/src/pagination-context.ts";
import { paginationLook } from "#/src/pagination-look.stylex.ts";
import type { PaginationFormatLabel } from "#/src/pagination-props.ts";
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

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: { default: "none", [paginationLook.whileNarrow]: "flex" },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: { default: null, ":nth-child(n)": paginationLook.fontSize },
    height: paginationLook.controlSize,
    justifyContent: "center",
    whiteSpace: "nowrap",
  },
});

export type PaginationLabelProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Gives the text, `Page 2 of 5` unless given. */
    formatLabel?: PaginationFormatLabel;
    children?: never;
  }
>;

const defaults = defaultsOf<PaginationLabelProps>("PaginationLabel")({});

const pageOfTotal = ({ page, totalPages }: Parameters<PaginationFormatLabel>[0]) =>
  `Page ${page} of ${totalPages}`;

export function PaginationLabel(rawProps: PaginationLabelProps) {
  const props = withDefaults(defaults, rawProps);
  const context = usePagination("Pagination.Label");
  const { root } = createParts("PaginationLabel", styles, props, {
    keep: ["children", "formatLabel"],
    carried: context.carried({ root: "label" }),
  });
  const text = () => {
    const { active, last } = context.position();
    const shown = { page: active, totalPages: last };
    return props.formatLabel?.(shown) ?? pageOfTotal(shown);
  };
  return <div {...root}>{text()}</div>;
}

PaginationLabel.classes = { root: stableClass("PaginationLabel", "root") };
PaginationLabel.extend = extend<PaginationLabelProps>;
PaginationLabel.withProps = withProps(PaginationLabel);
