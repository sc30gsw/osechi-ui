import { expect } from "vite-plus/test";
import { computed, pixelsInRem, unbuilt } from "#/spec/fixtures.ts";
import type { ComponentName, ContractId, Fixture, Props, Reference } from "#/spec/format.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";
import { body, cell, cropRows, foot, heading, row, table } from "#/spec/table-fixtures.ts";

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  renderRoot: undefined,
} as const;

const plainStatuses = {
  ...statuses,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const members = [
  "TableCaption",
  "TableThead",
  "TableTr",
  "TableTh",
  "TableTd",
  "TableTbody",
  "TableTfoot",
] as const;

type Member = (typeof members)[number];

function withMember(member: Member, props: Props): Fixture {
  const given = (name: Member) => (name === member ? props : {});
  return unbuilt("Table", {}, [
    unbuilt("TableCaption", given("TableCaption"), "What grows"),
    unbuilt("TableThead", given("TableThead"), [
      unbuilt("TableTr", given("TableTr"), [
        unbuilt("TableTh", given("TableTh"), "Crop"),
        unbuilt("TableTd", given("TableTd"), "Days"),
      ]),
    ]),
    unbuilt("TableTbody", given("TableTbody")),
    unbuilt("TableTfoot", given("TableTfoot")),
  ]);
}

const aMember = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const sizeArea = "style-props.sizes";
const marginArea = "style-props.margins";

const isCell = (member: Member) =>
  member === "TableTh" || member === "TableTd" || member === "TableCaption";

const limits = stylePropCases.filter(([prop]) => ["miw", "maw", "mih", "mah"].includes(prop));

const rowSizes = (member: Member): Partial<MemberEntry> => ({
  says: `miw, maw, mih and mah each change their properties on the root of ${member}, which take back their values when the prop is taken away; w and h are left out, for the columns and the cells size a row`,
  assert: (rendered) => expectStyleProps(rendered, limits),
});

const oneRow = { fixture: table({}, [body(row([cell("1")]))]) };

function withSizes(id: ContractId, given: Partial<MemberEntry>) {
  return (entry: MemberEntry): MemberEntry => (entry.id === id ? { ...entry, ...given } : entry);
}

function memberEntries(member: Member): MemberEntry[] {
  const part = member.slice("Table".length);
  const id = (area: string) => `Table.${part.toLowerCase()}-${area}` as ContractId;
  return [
    ...memberSuite({
      component: member,
      id,
      reference: aMember,
      fixture: (props) => withMember(member, props),
      statuses: plainStatuses,
    })
      .filter((entry) => member === "TableCaption" || entry.id !== id(marginArea))
      .map(withSizes(id(sizeArea), isCell(member) ? {} : rowSizes(member)))
      .map((entry) => onMember(member, members, entry)),
    outsideItsRoot(member, `Table.${part}`, "Table", id("context.outside")),
  ];
}

const scroller = (props: Props): Fixture =>
  unbuilt("TableScrollContainer", { minWidth: 500, ...props }, [
    table({}, [body(...cropRows, ...cropRows)]),
  ]);

const inner = { part: "inner" } as const;

const holds = { about: "every part", status: "holds" } as const;

const scrollerEntries: readonly MemberEntry[] = [
  {
    ...holds,
    id: "Table.scroller-size.min-width",
    says: "TableScrollContainer: the table is never narrower than minWidth, a number of pixels or a CSS length, and scrolls sideways in a narrower page",
    fixture: scroller({ w: 200 }),
    assert: ({ root, at, update }) => {
      const width = () => root.querySelector("table")?.getBoundingClientRect().width;
      const viewport = root.querySelector<HTMLElement>("[data-scrollarea-viewport]");
      expect(width(), "500").toBe(500);
      expect(viewport?.scrollWidth, "what scrolls").toBeGreaterThanOrEqual(500);
      expect(computed(at(inner), "--table-min-width"), "the variable").toBe(pixelsInRem(500));
      update({ minWidth: "300px" });
      expect(width(), "300px").toBe(300);
    },
  },
  {
    ...holds,
    id: "Table.scroller-size.max-height",
    says: "TableScrollContainer: with maxHeight a longer table scrolls down inside that height",
    fixture: scroller({ maxHeight: 100, scrollAreaProps: { offsetScrollbars: false } }),
    assert: ({ root }) => {
      expect(root.getBoundingClientRect().height, "scrollarea").toBe(100);
      const viewport = root.querySelector<HTMLElement>("[data-scrollarea-viewport]");
      expect(viewport?.scrollHeight, "what scrolls").toBeGreaterThan(200);
    },
  },
  {
    ...holds,
    id: "Table.scroller-type.native",
    says: "TableScrollContainer: type native scrolls with the scrollbars of the browser and renders no ScrollArea",
    fixture: scroller({ w: 200, type: "native", maxHeight: 100 }),
    assert: ({ root }) => {
      expect(root.querySelector("[data-scrollarea-viewport]"), "a ScrollArea").toBeNull();
      expect(computed(root, "overflow-x"), "overflow-x").toBe("auto");
      expect(root.scrollWidth, "what scrolls sideways").toBe(500);
      expect(root.scrollHeight, "what scrolls down").toBeGreaterThan(200);
    },
  },
  {
    ...holds,
    id: "Table.scroller-type.scroll-area-props",
    says: "TableScrollContainer: the ScrollArea makes room for its horizontal scrollbar, and for both with maxHeight, and scrollAreaProps reach it over that",
    fixture: scroller({}),
    assert: ({ root, update }) => {
      const room = () =>
        root.querySelector("[data-scrollarea-viewport]")?.getAttribute("data-offset-scrollbars");
      expect(room(), "unset").toBe("x");
      update({ maxHeight: 100 });
      expect(room(), "with maxHeight").toBe("xy");
      update({ scrollAreaProps: { offsetScrollbars: "y", type: "never" } });
      expect(room(), "given").toBe("y");
    },
  },
  {
    ...holds,
    id: "Table.scroller-type.scroll-area-look",
    says: "TableScrollContainer: the class and the style of scrollAreaProps are on the ScrollArea with its own, its own style winning, and unstyled drops the look of the ScrollArea too",
    fixture: scroller({
      class: "own",
      style: { "outline-color": "rgb(1, 2, 3)" },
      scrollAreaProps: {
        class: "given",
        style: { "outline-color": "rgb(4, 5, 6)", "text-indent": "7px" },
      },
    }),
    assert: ({ root, update }) => {
      expect([...root.classList], "the classes").toEqual(expect.arrayContaining(["own", "given"]));
      expect(computed(root, "outline-color"), "its own style").toBe("rgb(1, 2, 3)");
      expect(computed(root, "text-indent"), "the given style").toBe("7px");
      expect(computed(root, "overflow-y"), "the look of the ScrollArea").toBe("hidden");
      update({ unstyled: true });
      expect(computed(root, "overflow-y"), "unstyled").toBe("visible");
    },
  },
];

const scrollerSuite = memberSuite({
  component: "TableScrollContainer",
  id: (area) => `Table.scroller-${area}` as ContractId,
  reference: {
    props: ["minWidth", "maxHeight", "type", "scrollAreaProps"],
    parts: ["root", "inner"],
    variables: ["--table-min-width", "--table-max-height", "--table-overflow"],
    exports: [],
    polymorphic: false,
  },
  fixture: (props) => scroller({ type: "native", ...props }),
  statuses,
});

export function tableMembers({ parts, variables }: Reference): MemberEntry[] {
  return [
    ...memberSuite({
      component: "Table" satisfies ComponentName,
      id: (area) => `Table.${area}` as ContractId,
      reference: { ...aMember, parts, variables },
      fixture: (props) =>
        table(props, [
          unbuilt("TableCaption", {}, "A"),
          unbuilt("TableThead", {}, [row([heading("A")])]),
          body(row([cell("1")])),
          foot(row([cell("2")])),
        ]),
      statuses,
    }).map(withSizes(`Table.${sizeArea}` as ContractId, oneRow)),
    ...members.flatMap(memberEntries),
    ...scrollerSuite,
    ...scrollerEntries,
  ];
}
