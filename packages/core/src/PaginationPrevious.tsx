import * as stylex from "@stylexjs/stylex";
import type { JSX, ValidComponent } from "@solidjs/web";
import { children, Show, untrack } from "solid-js";
import { createPaginationEdge } from "#/src/create-pagination-edge.ts";
import { EdgeGlyph } from "#/src/pagination-glyphs.tsx";
import { paginationLook } from "#/src/pagination-look.stylex.ts";
import type { PaginationEdgeOwnProps } from "#/src/pagination-props.ts";
import { PaginationControl } from "#/src/PaginationControl.tsx";
import { unlessGivenOnRoot } from "#/src/part-attributes.ts";
import { isUnstyled } from "#/src/part-sources.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";

const styles = stylex.create({
  root: {},
  icon: {
    alignItems: "center",
    display: "flex",
    height: paginationLook.iconSize,
    justifyContent: "center",
    transform: {
      default: null,
      [`:is(${writingDirection.rightToLeft})`]: "scaleX(-1)",
    },
    width: paginationLook.iconSize,
  },
});

export type PaginationPreviousProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  PaginationEdgeOwnProps
>;

const defaults = defaultsOf<PaginationPreviousProps>("PaginationPrevious")({ component: "button" });

export function PaginationPrevious<T extends ValidComponent = "button">(
  props: PaginationPreviousProps<T>,
): JSX.Element;
export function PaginationPrevious(props: PaginationPreviousProps): JSX.Element;
export function PaginationPrevious(rawProps: PaginationPreviousProps) {
  const props = withDefaults(defaults, rawProps);
  const edge = createPaginationEdge("previous", "Pagination.Previous", () => props.disabled);
  const icon = children(() => props.icon);
  const { root, part } = createParts("PaginationPrevious", styles, props, {
    keep: ["disabled", "icon"],
    own: {
      get "aria-label"() {
        return unlessGivenOnRoot(props, "aria-label", "Previous page");
      },
    },
    carried: edge.carried,
    wraps: [],
  });
  return (
    <PaginationControl
      withPadding={false}
      onClick={edge.press}
      {...root}
      ref={[edge.ref, untrack(() => root.ref) ?? []]}
      component={props.component}
      renderRoot={props.renderRoot}
      disabled={edge.disabled()}
      unstyled={isUnstyled(props, edge.carried)}
    >
      <span {...part("icon")}>
        <Show when={rendersSomething(icon())} fallback={<EdgeGlyph edge="previous" />}>
          {icon()}
        </Show>
      </span>
    </PaginationControl>
  );
}

PaginationPrevious.classes = {
  root: stableClass("PaginationPrevious", "root"),
  icon: stableClass("PaginationPrevious", "icon"),
};
PaginationPrevious.extend = extend<PaginationPreviousProps>;
const generic: <T extends ValidComponent = "button">(
  props: PaginationPreviousProps<T>,
) => JSX.Element = PaginationPrevious;
PaginationPrevious.withProps = withProps(generic);
