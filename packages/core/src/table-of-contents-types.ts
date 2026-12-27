import type { Accessor } from "solid-js";
import type { UnstyledButtonProps } from "#/src/UnstyledButton.tsx";

type MaybeAccessor<Value> = Value | Accessor<Value>;

/** @public */
export type InitialTableOfContentsData = {
  /** 1 for the headings at the top, 2 for those in them, and so on. */
  depth: number;
  value: string;
  /** The `id` of the heading on the page. Without it, the control is kept for the heading that is read at its place. */
  id?: string;
};

/** @public */
export type TableOfContentsScrollSpyOptions = {
  /** Which elements are headings, `"h1, h2, h3, h4, h5, h6"` unless given. */
  selector?: MaybeAccessor<string | undefined>;
  /** The depth of a heading, the number in its tag name unless given. */
  getDepth?: (element: HTMLElement) => number;
  /** The text of a heading, its `textContent` unless given. */
  getValue?: (element: HTMLElement) => string;
  /** The element whose scrolls are followed, the window unless given. */
  scrollHost?: MaybeAccessor<HTMLElement | null | undefined>;
  /** How far from the top of the viewport a heading counts as reached, in pixels. */
  offset?: MaybeAccessor<number | undefined>;
};

/** @public */
export type TableOfContentsGetControlPropsPayload = {
  /** Whether the page is scrolled to the heading. */
  readonly active: boolean;
  readonly data: InitialTableOfContentsData & {
    /** The heading's element, `undefined` until the headings are read from the page. */
    readonly getNode: () => HTMLElement | undefined;
  };
};

/** @public */
export type TableOfContentsControlProps = Omit<UnstyledButtonProps, "component"> &
  Readonly<Record<string, unknown>>;
