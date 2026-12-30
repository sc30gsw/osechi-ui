import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import {
  accordionReference,
  schemes,
  separatorReference,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

type GridProps = Partial<PropsOf<"DataGrid">>;

const columns = [{ id: "name", accessorKey: "name", header: "Name" }] as unknown as NonNullable<
  GridProps["columns"]
>;

const grid = (props: GridProps = {}) =>
  fixture("DataGrid", { data: [{ name: "Ada" }], columns, ...props });

const headerCell = { at: { part: "th" } } as const;
const cell = { at: { part: "td" } } as const;
const body = { at: { part: "tbody" } } as const;
const row = { at: { part: "tr" } } as const;

const focusedRow = { ...row, state: "focus-visible" } as const;

const sizes = {
  xs: { font: "12px", height: "28px", padding: "8px" },
  sm: { font: "13px", height: "32px", padding: "10px" },
  md: { font: "14px", height: "36px", padding: "12px" },
  lg: { font: "15px", height: "44px", padding: "14px" },
  xl: { font: "16px", height: "52px", padding: "16px" },
} as const;

export const dataGridLook: LookSpec = [
  looks(grid(), "border-top-left-radius", "20px"),
  looks(grid(), "padding-inline-start", "4px"),
  looks(grid(), "padding-bottom", "4px"),
  looks(grid(), "border-top-width", separatorReference.thickness),
  looks(grid(), "font-weight", "500", undefined, headerCell),
  looks(grid(), "outline-style", "none", undefined, row),
  looks(grid(), "outline-style", "solid", undefined, focusedRow),
  looks(grid(), "outline-width", statuses.focusRingWidth, undefined, focusedRow),
  looks(grid(), "outline-offset", "-2px", undefined, focusedRow),
  looks(grid(), "border-top-left-radius", "16px", undefined, focusedRow),
  ...(["xs", "sm", "md", "lg", "xl"] as const).flatMap((size) => [
    looks(grid({ size }), "font-size", sizes[size].font, undefined, cell),
    looks(grid({ size }), "font-size", sizes[size].font, undefined, headerCell),
    looks(grid({ size }), "height", sizes[size].height, undefined, cell),
    looks(grid({ size }), "height", sizes[size].height, undefined, headerCell),
    looks(grid({ size }), "padding-inline-start", sizes[size].padding, undefined, cell),
  ]),
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    const tray = accordionReference.surfaceSecondary[scheme];
    return [
      looks(grid(), "background-color", tray, undefined, { scheme }),
      looks(grid(), "border-top-color", separatorReference.color[scheme], undefined, { scheme }),
      looks(grid(), "background-color", tokens.surface, undefined, { ...body, scheme }),
      looks(grid(), "color", tokens.muted, undefined, { ...headerCell, scheme }),
      looks(grid(), "color", tokens.foreground, undefined, { ...cell, scheme }),
      looks(grid(), "outline-color", tokens.accent, undefined, { ...focusedRow, scheme }),
      looks(
        grid({ highlightOnHover: true }),
        "background-color",
        `color-mix(in oklab, ${tokens.surface} 40%, ${tray})`,
        undefined,
        { ...row, scheme, state: "hover" },
      ),
      looks(grid(), "background-color", "transparent", undefined, {
        ...row,
        scheme,
        state: "hover",
      }),
    ];
  }),
];
