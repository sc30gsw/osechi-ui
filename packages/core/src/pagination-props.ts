import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import type { paginationRootVariables } from "#/src/PaginationRoot.variables.ts";
import type { ScaleKey, VariableProp } from "#/src/style-props.ts";

type NamedSize = "xs" | "sm" | "md" | "lg" | "xl";

export type PaginationItem = number | "dots";

/** @public */
export type PaginationController = {
  readonly range: Accessor<PaginationItem[]>;
  readonly active: Accessor<number>;
  readonly total: Accessor<number>;
  readonly startValue: Accessor<number>;
  readonly setPage: (page: number) => void;
  readonly next: () => void;
  readonly previous: () => void;
  readonly first: () => void;
  readonly last: () => void;
};

/** @public */
export type PaginationFormatLabel = (input: {
  readonly page: number;
  readonly totalPages: number;
}) => string | undefined;

export type PaginationDotsIcon = string | number | (() => JSX.Element);

export type PaginationRootOwnProps = {
  /** The height and the least width of a control, `md` unless given: `xs` to `xl`, an `input-*` key as high as an `Input` of that size, a number of pixels or any CSS length. The text grows with a named size, and is the `sm` font size for a number or a CSS length. */
  size?: VariableProp<
    typeof paginationRootVariables,
    "pagination-control-size",
    NamedSize | `input-${ScaleKey<"control-height">}` | number | (string & {})
  >;
  /** What `createPagination` returns. It then holds the state, and `total`, `value`, `defaultValue`, `onChange`, `siblings`, `boundaries` and `startValue` are ignored. */
  controller?: PaginationController | null;
  /** The last page. Needed unless `controller` is given. */
  total?: number;
  /** The active page. Giving it makes the pagination controlled. */
  value?: number;
  /** The first active page while uncontrolled, `startValue` unless given. */
  defaultValue?: number;
  /** Called with the page that the user asks for. */
  onChange?: (page: number) => void;
  /** Disables every control. */
  disabled?: boolean;
  /** How many pages to show on each side of the active one. */
  siblings?: number;
  /** How many pages to show at each end. */
  boundaries?: number;
  /** The colour of the active page: a palette, a palette's shade or any CSS colour. `--osechi-color-default` unless given. */
  color?: OsechiColor;
  /** The theme's `autoContrast` unless given. `false` makes the text on `color` the theme's white. */
  autoContrast?: boolean;
  /** The theme's `defaultRadius` unless given, and the `3xl` radius when the theme has none. */
  radius?: VariableProp<typeof paginationRootVariables, "pagination-control-radius">;
  /** Called before the page moves when the next control is pressed. */
  onNextPage?: () => void;
  /** Called before the page moves when the previous control is pressed. */
  onPreviousPage?: () => void;
  /** Called before the page moves when the first control is pressed. */
  onFirstPage?: () => void;
  /** Called before the page moves when the last control is pressed. */
  onLastPage?: () => void;
  /** Props for the control of each page. They go over the ones it has, `onClick` among them, and `children` takes the place of the number. */
  getItemProps?: (page: number) => Readonly<Record<string, unknown>> | undefined;
  /** The first page, 1 unless given. */
  startValue?: number;
  /** `responsive` shows `Pagination.Label` in place of the pages while the pagination is at most 400 pixels wide. It measures the root, whose content then gives it no width, so in a `Group` or another flex row give the root one, such as `w="100%"` or `flex={1}`. */
  layout?: "default" | "responsive";
};

export type PaginationEdgeOwnProps = {
  /** Drawn in place of the default icon, and mirrored in right-to-left text as that one is. */
  icon?: JSX.Element;
  /** Unless given, the control is disabled while it leads nowhere. */
  disabled?: boolean;
  children?: never;
};
