import * as stylex from "@stylexjs/stylex";
import { createMemo, For, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import { usePagination } from "#/src/pagination-context.ts";
import { keepFocusWithin } from "#/src/pagination-focus.ts";
import { paginationLook } from "#/src/pagination-look.stylex.ts";
import type { PaginationDotsIcon } from "#/src/pagination-props.ts";
import { PaginationControl } from "#/src/PaginationControl.tsx";
import { PaginationDots } from "#/src/PaginationDots.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {
    display: { default: "contents", [paginationLook.whileNarrow]: "none" },
  },
});

export type PaginationItemsProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Drawn in place of each run of dots: text, a number, or a function called for each run. */
    dotsIcon?: PaginationDotsIcon;
    children?: never;
  }
>;

const defaults = defaultsOf<PaginationItemsProps>("PaginationItems")({});

function Page(props: { readonly page: number; readonly goTo: (page: number) => void }) {
  const context = usePagination("Pagination.Items");
  const given = createMemo(() => context.itemProps(props.page));
  return (
    <PaginationControl
      active={context.position().active === props.page}
      onClick={() => props.goTo(props.page)}
      {...given()}
    >
      {(given()?.children as JSX.Element) ?? props.page}
    </PaginationControl>
  );
}

export function PaginationItems(rawProps: PaginationItemsProps) {
  const props = withDefaults(defaults, rawProps);
  const context = usePagination("Pagination.Items");
  const { root } = createParts("PaginationItems", styles, props, {
    keep: ["children", "dotsIcon"],
    carried: context.carried({ root: "items" }),
  });
  const dots = () => (typeof props.dotsIcon === "function" ? props.dotsIcon() : props.dotsIcon);
  const goTo = (page: number) => {
    context.pressed.forget();
    context.goTo(page);
  };
  let list: HTMLElement | undefined;
  keepFocusWithin(() => list, context.range);
  return (
    <div
      {...root}
      ref={[
        (element: HTMLElement) => {
          list = element;
        },
        untrack(() => root.ref) ?? [],
      ]}
    >
      <For each={context.range()}>
        {(item) =>
          item === "dots" ? <PaginationDots icon={dots()} /> : <Page page={item} goTo={goTo} />
        }
      </For>
    </div>
  );
}

PaginationItems.classes = { root: stableClass("PaginationItems", "root") };
PaginationItems.extend = extend<PaginationItemsProps>;
PaginationItems.withProps = withProps(PaginationItems);
