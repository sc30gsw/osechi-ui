import type { JSX } from "@solidjs/web";
import type { PaginationEdge } from "#/src/pagination-states.ts";

const lines: Readonly<Record<PaginationEdge, string>> = {
  first: "M7 4 3.5 7.5 7 11M11.5 4 8 7.5l3.5 3.5",
  previous: "M9 4 5.5 7.5 9 11",
  next: "M6 4l3.5 3.5L6 11",
  last: "M3.5 4 7 7.5 3.5 11M8 4l3.5 3.5L8 11",
};

export function EdgeGlyph(props: { readonly edge: PaginationEdge }): JSX.Element {
  return (
    <svg width="100%" height="100%" viewBox="0 0 15 15" fill="none" aria-hidden="true">
      <path
        d={lines[props.edge]}
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export function DotsGlyph(): JSX.Element {
  return (
    <svg width="1em" height="1em" viewBox="0 0 15 15" fill="currentColor" aria-hidden="true">
      <circle cx="3.5" cy="7.5" r="1.1" />
      <circle cx="7.5" cy="7.5" r="1.1" />
      <circle cx="11.5" cy="7.5" r="1.1" />
    </svg>
  );
}
