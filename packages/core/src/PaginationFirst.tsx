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

export type PaginationFirstProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  PaginationEdgeOwnProps
>;

const defaults = defaultsOf<PaginationFirstProps>("PaginationFirst")({ component: "button" });

export function PaginationFirst<T extends ValidComponent = "button">(
  props: PaginationFirstProps<T>,
): JSX.Element;
export function PaginationFirst(props: PaginationFirstProps): JSX.Element;
export function PaginationFirst(rawProps: PaginationFirstProps) {
  const props = withDefaults(defaults, rawProps);
  const edge = createPaginationEdge("first", "Pagination.First", () => props.disabled);
  const icon = children(() => props.icon);
  const { root, part } = createParts("PaginationFirst", styles, props, {
    keep: ["disabled", "icon"],
    own: {
      get "aria-label"() {
        return unlessGivenOnRoot(props, "aria-label", "First page");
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
        <Show when={rendersSomething(icon())} fallback={<EdgeGlyph edge="first" />}>
          {icon()}
        </Show>
      </span>
    </PaginationControl>
  );
}

PaginationFirst.classes = {
  root: stableClass("PaginationFirst", "root"),
  icon: stableClass("PaginationFirst", "icon"),
};
PaginationFirst.extend = extend<PaginationFirstProps>;
const generic: <T extends ValidComponent = "button">(
  props: PaginationFirstProps<T>,
) => JSX.Element = PaginationFirst;
PaginationFirst.withProps = withProps(generic);
