import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const tableFixtures = {
  Table: {
    tag: "table",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: {
      data: {},
      highlightOnHover: true,
      highlightOnHoverColor: "red",
      stickyHeader: true,
      stickyHeaderOffset: 1,
      striped: true,
      stripedColor: "red",
      tabularNums: true,
      withColumnBorders: true,
      withRowBorders: true,
      withTableBorder: true,
    },
  },
  TableCaption: {
    tag: "caption",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Table",
  },
  TableScrollContainer: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content", minWidth: 100 },
    wraps: "ScrollArea",
    standalone: true,
    keptOff: { maxHeight: 10, minWidth: 10, scrollAreaProps: {}, type: "native" },
  },
  TableTbody: {
    tag: "tbody",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Table",
  },
  TableTd: {
    tag: "td",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Table",
  },
  TableTfoot: {
    tag: "tfoot",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Table",
  },
  TableTh: {
    tag: "th",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Table",
  },
  TableThead: {
    tag: "thead",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Table",
  },
  TableTr: {
    tag: "tr",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Table",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof tableFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
