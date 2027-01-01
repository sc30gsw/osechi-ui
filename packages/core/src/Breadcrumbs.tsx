import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import {
  children,
  createMemo,
  createSignal,
  For,
  isHydrating,
  onHydrationEnd,
  Show,
  untrack,
} from "solid-js";
import { BreadcrumbsChevron } from "#/src/breadcrumbs-chevron.tsx";
import { CollapsedPath, type CollapseProps } from "#/src/breadcrumbs-collapsed.tsx";
import { createRows, type Row } from "#/src/breadcrumbs-rows.ts";
import { BreadcrumbsEllipsis } from "#/src/BreadcrumbsEllipsis.tsx";
import { breadcrumbsVariables } from "#/src/Breadcrumbs.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const lineHeight = "calc(10 / 7)";

const styles = stylex.create({
  root: {
    alignItems: "center",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    display: "flex",
    flexWrap: { default: "wrap", "[data-collapse]": "nowrap" },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight,
    minWidth: { default: null, "[data-collapse]": 0 },
    rowGap: "0.25rem",
    width: { default: null, "[data-collapse]": "100%" },
  },
  breadcrumb: {
    "--text-fz": "1em",
    "--text-lh": lineHeight,
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    boxSizing: "border-box",
    display: "flex",
    maxWidth: "100%",
    whiteSpace: "nowrap",
  },
  separator: {
    alignItems: "center",
    color: tokens["--osechi-color-muted"],
    display: "flex",
    flexShrink: 0,
    justifyContent: "center",
    marginInlineEnd: "var(--bc-separator-margin, 0.375rem)",
    marginInlineStart: "var(--bc-separator-margin, 0.25rem)",
  },
});

export type BreadcrumbsProps = ElementProps<
  "nav",
  typeof styles,
  {
    /** Drawn between each two children, a chevron unless given: text, a number, or a function called once for each place, which an element needs. Hidden from assistive technology. */
    separator?: string | number | boolean | null | (() => JSX.Element);
    /** The space on each side of a separator: a key of the `spacing` scale, a number of pixels or any CSS length. 4 pixels before it and 6 after it unless given. */
    separatorMargin?: VariableProp<typeof breadcrumbsVariables, "bc-separator-margin">;
    /** Keeps the path on one line. The breadcrumbs that do not fit go into a menu that a button with three dots opens, and a press on an item there is a press on its link. */
    collapse?: boolean;
    /** The end of the path that goes into the menu first: `start`, which keeps the current page and the pages just above it, or `end`. */
    collapseFrom?: CollapseProps["collapseFrom"];
    /** The fewest breadcrumbs that stay in the path, even where they do not fit. None unless given. */
    minVisibleItems?: number;
    /** Given to the button that opens the menu, an `IconButton` named "Show collapsed breadcrumbs". */
    overflowButtonProps?: CollapseProps["overflowButtonProps"];
    /** Given to the `Menu` that holds the breadcrumbs that do not fit. */
    menuProps?: CollapseProps["menuProps"];
    /** The path, from the start page to the current one. Each child, those of a list or a fragment included, stands in a `breadcrumb` part of its own. Give the current page `aria-current="page"`. A `Breadcrumbs.Ellipsis` stands for the levels that the app leaves out. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<BreadcrumbsProps>(breadcrumbsVariables)({ collapseFrom: "start" });

export function Breadcrumbs(rawProps: BreadcrumbsProps) {
  const props = withDefaults(defaults, rawProps);
  const resolved = children(() => props.children);
  let nav: HTMLElement | undefined;
  const [holdsTheMarkup, setHoldsTheMarkup] = createSignal(isHydrating());
  if (untrack(holdsTheMarkup)) onHydrationEnd(() => setHoldsTheMarkup(false));
  const isWhole = createMemo(() => nav?.querySelector("template") === null, {
    ssrSource: "client",
    loadingValue: false,
  });
  const rows = createRows(() => nav);
  const { root, part } = createParts(breadcrumbsVariables, styles, props, {
    variables: {
      "bc-separator-margin": "separatorMargin",
      "bc-target": () => 44,
    },
    keep: [
      "children",
      "collapse",
      "collapseFrom",
      "menuProps",
      "minVisibleItems",
      "overflowButtonProps",
      "separator",
    ],
    mod: () => ({ collapse: Boolean(props.collapse) }),
    fallback: { "aria-label": () => "Breadcrumbs" },
  });
  const given = () => (typeof props.separator === "function" ? props.separator() : props.separator);
  const separator = () => (
    <div {...part("separator")} aria-hidden="true">
      <Show
        when={props.separator !== undefined}
        fallback={<BreadcrumbsChevron unstyled={props.unstyled} />}
      >
        {given()}
      </Show>
    </div>
  );
  const breadcrumb = (row: () => Row) => (
    <div {...part("breadcrumb")} data-breadcrumb="">
      {row().content}
    </div>
  );
  const path = () => rows(resolved.toArray(), holdsTheMarkup() && !isWhole());
  return (
    <nav {...root} ref={[(element) => (nav = element), untrack(() => root.ref) ?? []]}>
      <Show
        when={props.collapse}
        fallback={
          <For each={path()} keyed={(row) => row.key}>
            {(row, index) => (
              <>
                <Show when={index() > 0}>{separator()}</Show>
                {breadcrumb(row)}
              </>
            )}
          </For>
        }
      >
        <CollapsedPath
          list={() => nav}
          path={path}
          settings={props}
          looks={() => [props.separator, props.separatorMargin]}
          breadcrumb={breadcrumb}
          separator={separator}
        />
      </Show>
    </nav>
  );
}

Breadcrumbs.Ellipsis = BreadcrumbsEllipsis;

Breadcrumbs.classes = {
  root: stableClass("Breadcrumbs", "root"),
  breadcrumb: stableClass("Breadcrumbs", "breadcrumb"),
  separator: stableClass("Breadcrumbs", "separator"),
};
Breadcrumbs.extend = extend<BreadcrumbsProps>;
Breadcrumbs.withProps = withProps(Breadcrumbs);
