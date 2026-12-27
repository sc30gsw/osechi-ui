import * as stylex from "@stylexjs/stylex";
import type { JSX, ValidComponent } from "@solidjs/web";
import { untrack } from "solid-js";
import { createPaginationEdge } from "#/src/create-pagination-edge.ts";
import { edgeLook } from "#/src/pagination-edge-look.ts";
import { EdgeIcon } from "#/src/pagination-glyphs.tsx";
import type { PaginationEdgeOwnProps } from "#/src/pagination-props.ts";
import { PaginationControl } from "#/src/PaginationControl.tsx";
import { isUnstyled } from "#/src/part-sources.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";

const own = stylex.create({ root: {}, icon: {} });

const styles = withSharedLook(edgeLook, own);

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
  const edge = createPaginationEdge("first", props);
  const { root, part } = createParts("PaginationFirst", styles, props, {
    keep: ["disabled", "icon"],
    own: edge.own,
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
        <EdgeIcon edge="first" given={props.icon} />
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
