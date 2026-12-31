import { looks } from "#/spec/fixtures.ts";
import type { LookSpec, Props } from "#/spec/format.ts";
import {
  accordionReference,
  schemes,
  separatorReference,
  visualReference,
} from "#/spec/look/reference.ts";
import { body as bodyOf, cropRows, garden, table } from "#/spec/table-fixtures.ts";

const reference = {
  tray: { radius: "1.25rem", padding: "0.25rem" },
  fontSize: "0.875rem",
  lineHeight: "1.25rem",
  heading: {
    fontSize: "0.75rem",
    lineHeight: "1rem",
    fontWeight: "500",
    paddingTop: "0.625rem",
    paddingInline: "1rem",
    radius: "1rem",
  },
  cell: { paddingTop: "0.75rem", paddingInline: "1rem" },
} as const;

const heading = { of: "Table", part: "th" } as const;
const cell = { of: "Table", part: "td" } as const;
const caption = { of: "Table", part: "caption" } as const;
const body = { of: "Table", part: "tbody" } as const;
const row = { of: "Table", part: "tr" } as const;
const shown = (props: Props = {}) => garden(props);
const transparent = (props: Props = {}) => garden({ variant: "transparent", ...props });

const rows = (props: Props = {}) =>
  table({ highlightOnHover: true, ...props }, [bodyOf(...cropRows)]);

const mixed = (one: string, share: number, other: string) =>
  `color-mix(in oklab, ${one} ${share}%, ${other})`;

export const tableLook: LookSpec = [
  looks(shown(), "font-size", reference.fontSize),
  looks(shown(), "line-height", reference.lineHeight),
  looks(shown(), "border-start-start-radius", reference.tray.radius),
  looks(shown(), "padding-inline-start", reference.tray.padding),
  looks(shown(), "padding-bottom", reference.tray.padding),
  looks(shown(), "padding-top", "0px"),
  looks(shown(), "font-size", reference.heading.fontSize, undefined, { at: heading }),
  looks(shown(), "line-height", reference.heading.lineHeight, undefined, { at: heading }),
  looks(shown(), "font-weight", reference.heading.fontWeight, undefined, { at: heading }),
  looks(shown(), "padding-top", reference.heading.paddingTop, undefined, { at: heading }),
  looks(shown(), "padding-inline-start", reference.heading.paddingInline, undefined, {
    at: heading,
  }),
  looks(transparent(), "border-start-start-radius", reference.heading.radius, undefined, {
    at: heading,
  }),
  looks(transparent(), "border-end-start-radius", reference.heading.radius, undefined, {
    at: heading,
  }),
  looks(transparent(), "padding-bottom", "0px"),
  looks(shown(), "padding-top", reference.cell.paddingTop, undefined, { at: cell }),
  looks(shown(), "padding-inline-start", reference.cell.paddingInline, undefined, { at: cell }),
  ...schemes.flatMap((scheme) => {
    const { foreground, muted, neutral, surface } = visualReference[scheme];
    const tray = accordionReference.surfaceSecondary[scheme];
    const line = separatorReference.color[scheme];
    return [
      looks(shown(), "background-color", tray, undefined, { scheme }),
      looks(shown(), "color", foreground, undefined, { scheme }),
      looks(shown(), "background-color", surface, undefined, { at: body, scheme }),
      looks(shown(), "color", muted, undefined, { at: heading, scheme }),
      looks(shown(), "color", muted, undefined, { at: caption, scheme }),
      looks(shown(), "border-top-color", line, undefined, { at: cell, scheme }),
      looks(shown({ withTableBorder: true }), "border-top-color", line, undefined, { scheme }),
      looks(transparent(), "background-color", tray, undefined, { at: heading, scheme }),
      looks(rows(), "background-color", mixed(surface, 40, tray), undefined, {
        at: row,
        scheme,
        state: "hover",
      }),
      looks(
        rows({ variant: "transparent" }),
        "background-color",
        mixed(neutral, 50, "transparent"),
        undefined,
        { at: row, scheme, state: "hover" },
      ),
    ];
  }),
];
