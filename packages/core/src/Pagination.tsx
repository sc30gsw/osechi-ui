import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import type { GroupProps } from "#/src/Group.tsx";
import { type PaginationPart, paginationParts } from "#/src/pagination-context.ts";
import { PaginationGroup } from "#/src/pagination-group.tsx";
import type {
  PaginationDotsIcon,
  PaginationFormatLabel,
  PaginationRootOwnProps,
} from "#/src/pagination-props.ts";
import { lastPage, type PaginationEdge } from "#/src/pagination-states.ts";
import { PaginationControl } from "#/src/PaginationControl.tsx";
import { PaginationDots } from "#/src/PaginationDots.tsx";
import { PaginationFirst } from "#/src/PaginationFirst.tsx";
import { PaginationItems } from "#/src/PaginationItems.tsx";
import { PaginationLabel } from "#/src/PaginationLabel.tsx";
import { PaginationLast } from "#/src/PaginationLast.tsx";
import { PaginationNext } from "#/src/PaginationNext.tsx";
import { PaginationPrevious } from "#/src/PaginationPrevious.tsx";
import { PaginationRoot } from "#/src/PaginationRoot.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type PaginationProps = ElementProps<
  "nav",
  typeof styles,
  PaginationRootOwnProps & {
    children?: never;
    /** Shows the controls that go to the first and the last page. */
    withEdges?: boolean;
    /** Shows the controls that go to the previous and the next page. */
    withControls?: boolean;
    /** Shows the pages, or in the `responsive` layout the pages and the label. */
    withPages?: boolean;
    /** Props for the first, previous, next and last controls. They go over the ones each has, `onClick` among them. */
    getControlProps?: (control: PaginationEdge) => Readonly<Record<string, unknown>> | undefined;
    firstIcon?: JSX.Element;
    previousIcon?: JSX.Element;
    nextIcon?: JSX.Element;
    lastIcon?: JSX.Element;
    /** Drawn in place of each run of dots: text, a number, or a function called for each run. */
    dotsIcon?: PaginationDotsIcon;
    /** The space between the controls: a key of the `spacing` scale, a number of pixels or any CSS length. */
    gap?: GroupProps["gap"];
    /** Renders nothing while there is one page. */
    hideWithOnePage?: boolean;
    /** Gives the text of the label in the `responsive` layout, `Page 2 of 5` unless given. */
    formatLabel?: PaginationFormatLabel;
  },
  PaginationPart
>;

const defaults = defaultsOf<PaginationProps>("Pagination", [
  { component: "PaginationRoot", props: ["controller", "layout", "size", "startValue", "total"] },
])({
  gap: 4,
  startValue: 1,
  withControls: true,
  withPages: true,
});

export function Pagination(rawProps: PaginationProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Pagination", styles, props, {
    keep: [
      "children",
      "dotsIcon",
      "firstIcon",
      "formatLabel",
      "gap",
      "getControlProps",
      "hideWithOnePage",
      "lastIcon",
      "nextIcon",
      "previousIcon",
      "size",
      "withControls",
      "withEdges",
      "withPages",
    ],
    wraps: paginationParts,
  });
  const total = () => (props.controller ? props.controller.total() : props.total);
  const first = () =>
    props.controller ? props.controller.startValue() : Math.max(props.startValue, 1);
  const hasPages = () => {
    const pages = total();
    if (pages === undefined || !(pages > 0)) return false;
    return !(props.hideWithOnePage && lastPage(pages, first()) === first());
  };
  return (
    <Show when={hasPages()}>
      <PaginationRoot {...root} size={props.size}>
        <PaginationGroup gap={props.gap}>
          <Show when={props.withEdges}>
            <PaginationFirst icon={props.firstIcon} {...props.getControlProps?.("first")} />
          </Show>
          <Show when={props.withControls}>
            <PaginationPrevious
              icon={props.previousIcon}
              {...props.getControlProps?.("previous")}
            />
          </Show>
          <Show when={props.withPages}>
            <PaginationItems dotsIcon={props.dotsIcon} />
            <Show when={props.layout === "responsive"}>
              <PaginationLabel formatLabel={props.formatLabel} />
            </Show>
          </Show>
          <Show when={props.withControls}>
            <PaginationNext icon={props.nextIcon} {...props.getControlProps?.("next")} />
          </Show>
          <Show when={props.withEdges}>
            <PaginationLast icon={props.lastIcon} {...props.getControlProps?.("last")} />
          </Show>
        </PaginationGroup>
      </PaginationRoot>
    </Show>
  );
}

Pagination.Root = PaginationRoot;
Pagination.Control = PaginationControl;
Pagination.Dots = PaginationDots;
Pagination.First = PaginationFirst;
Pagination.Last = PaginationLast;
Pagination.Next = PaginationNext;
Pagination.Previous = PaginationPrevious;
Pagination.Items = PaginationItems;
Pagination.Label = PaginationLabel;
Pagination.classes = stableClassesLike("Pagination", PaginationRoot.classes);
Pagination.varsResolver = PaginationRoot.varsResolver;
Pagination.extend = extend<PaginationProps>;
Pagination.withProps = withProps(Pagination);
