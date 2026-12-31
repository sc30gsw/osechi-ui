import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type {
  Address,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: ["size", "gap", "orientation", "withDivider", "labelWidth"],
  parts: ["root", "item", "itemLabel", "itemValue"],
  variables: ["--data-list-fz", "--data-list-lh", "--data-list-gap", "--data-list-label-width"],
  exports: [
    "DataListItem",
    "DataListItemLabel",
    "DataListItemValue",
    "DataList.Item",
    "DataList.ItemLabel",
    "DataList.ItemValue",
  ],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const members = ["DataListItem", "DataListItemLabel", "DataListItemValue"] as const;

type Member = (typeof members)[number];

const partOf = {
  DataListItem: "item",
  DataListItemLabel: "itemLabel",
  DataListItemValue: "itemValue",
} as const satisfies Record<Member, string>;

const row = (given: Readonly<Partial<Record<Member, Props>>> = {}): Node<"DataListItem"> =>
  unbuilt("DataListItem", given.DataListItem ?? {}, [
    unbuilt("DataListItemLabel", given.DataListItemLabel ?? {}, "Status"),
    unbuilt("DataListItemValue", given.DataListItemValue ?? {}, "Paid"),
  ]);

const listOf = (props: Props, given: Readonly<Partial<Record<Member, Props>>> = {}): Fixture =>
  unbuilt("DataList", props, [row(given)]);

const rows = (props: Props): Fixture => unbuilt("DataList", { w: 400, ...props }, [row(), row()]);

const item = { of: "DataListItem", part: "root" } as const;
const label = { of: "DataListItemLabel", part: "root" } as const;
const value = { of: "DataListItemValue", part: "root" } as const;

const boxesOf =
  ({ all }: Pick<Rendered, "all">) =>
  (address: Address) =>
    all(address).map((element) => element.getBoundingClientRect());

const entries: readonly Entry[] = [
  {
    id: "DataList.semantics.list",
    says: "it is a description list whose items hold a term and its description",
    about: "every part",
    fixture: rows({}),
    assert: async ({ root, all, axe }) => {
      expect(root.localName, "the root").toBe("dl");
      expect(
        all(item).map(({ localName }) => localName),
        "the items",
      ).toEqual(["div", "div"]);
      expect(all(label)[0]?.localName, "the label").toBe("dt");
      expect(all(value)[0]?.localName, "the value").toBe("dd");
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "DataList.layout.orientation",
    says: "a horizontal list puts each label beside its value, and a vertical one above it, as wide as the item",
    about: "prop orientation",
    fixture: rows({}),
    assert: ({ all, root, update }) => {
      const boxes = boxesOf({ all });
      expect(root.dataset.orientation, "horizontal unless given").toBe("horizontal");
      expect(boxes(value)[0]?.left, "beside").toBeCloseTo((boxes(label)[0]?.right ?? 0) + 8, 0);
      update({ orientation: "vertical" });
      expect(boxes(value)[0]?.top, "above").toBeCloseTo(boxes(label)[0]?.bottom ?? 0, 0);
      expect(boxes(label)[0]?.width, "its width").toBeCloseTo(400, 0);
    },
    status: "holds",
  },
  {
    id: "DataList.layout.label-width",
    says: "labelWidth sets the width of every label beside its value, and nothing above it",
    about: "prop labelWidth",
    fixture: rows({ labelWidth: "50%" }),
    assert: ({ all, update }) => {
      const widths = () => boxesOf({ all })(label).map(({ width }) => Math.round(width));
      expect(widths(), "a part of the item").toEqual([200, 200]);
      update({ labelWidth: 80 });
      expect(widths(), "pixels").toEqual([80, 80]);
      update({ orientation: "vertical" });
      expect(widths(), "a vertical list").toEqual([400, 400]);
    },
    status: "holds",
  },
  {
    id: "DataList.layout.gap",
    says: "gap is the space between two items",
    about: "prop gap",
    fixture: rows({ gap: 30 }),
    assert: ({ all }) => {
      const [first, second] = boxesOf({ all })(item);
      expect((second?.top ?? 0) - (first?.bottom ?? 0)).toBeCloseTo(30, 0);
    },
    status: "holds",
  },
  {
    id: "DataList.layout.divider",
    says: "withDivider draws a line above every item but the first, with the gap on both sides of it",
    about: "prop withDivider",
    fixture: rows({ gap: 30, withDivider: true }),
    assert: ({ all, root, update }) => {
      const lines = () => all(item).map((each) => computed(each, "border-top-width"));
      expect(root.hasAttribute("data-with-divider"), "data-with-divider").toBe(true);
      expect(lines(), "the lines").toEqual(["0px", "1px"]);
      const [first, second] = boxesOf({ all })(item);
      expect((second?.top ?? 0) - (first?.bottom ?? 0), "above the line").toBeCloseTo(30, 0);
      expect(computed(all(item)[1] ?? root, "padding-top"), "under the line").toBe("30px");
      update({ withDivider: false });
      expect(lines(), "without it").toEqual(["0px", "0px"]);
    },
    status: "holds",
  },
  {
    id: "DataList.layout.theme-scale",
    says: "a theme's scale of 2 doubles the line that withDivider draws",
    about: "prop withDivider",
    fixture: {
      ...rows({ withDivider: true }),
      provider: { props: { theme: { scale: 2 } } },
    },
    assert: ({ all }) => {
      expect(all(item).map((each) => computed(each, "border-top-width"))).toEqual(["0px", "2px"]);
    },
    status: "holds",
  },
  {
    id: "DataList.layout.nested",
    says: "a list inside a value follows its own props and not those of the list around it",
    about: "prop withDivider",
    fixture: unbuilt(
      "DataList",
      { gap: 30, labelWidth: 200, orientation: "vertical", size: "lg", withDivider: true },
      [
        unbuilt("DataListItem", {}, [
          unbuilt("DataListItemValue", {}, [unbuilt("DataList", {}, [row(), row()])]),
        ]),
      ],
    ),
    assert: ({ all }) => {
      const inner = all(item)[2];
      if (inner === undefined) throw new Error("no second item in the inner list");
      expect(computed(inner, "flex-direction"), "its direction").toBe("row");
      expect(computed(inner, "border-top-width"), "its line").toBe("0px");
      const list = inner.parentElement ?? inner;
      expect(computed(list, "row-gap"), "its gap").toBe("12px");
      expect(computed(list, "font-size"), "its size").toBe("14px");
      expect(computed(all(label)[0] ?? inner, "width"), "its labels").toBe("120px");
    },
    status: "holds",
  },
  {
    id: "DataList.layout.one-label",
    says: "w on one label sets its width beside its value, and leaves the other labels",
    about: "part itemLabel",
    fixture: unbuilt("DataList", { w: 400 }, [row({ DataListItemLabel: { w: 200 } }), row()]),
    assert: ({ all }) => {
      expect(all(label).map((each) => computed(each, "width"))).toEqual(["200px", "120px"]);
    },
    status: "holds",
  },
  {
    id: "DataList.layout.one-item",
    says: "--data-list-label-width and --data-list-gap on one item change that item alone",
    about: "part item",
    fixture: unbuilt("DataList", { w: 400, withDivider: true }, [
      row(),
      row({
        DataListItem: { style: { "--data-list-label-width": "90px", "--data-list-gap": "30px" } },
      }),
      row(),
    ]),
    assert: ({ all }) => {
      expect(
        all(label).map((each) => computed(each, "width")),
        "the labels",
      ).toEqual(["120px", "90px", "120px"]);
      expect(
        all(item).map((each) => computed(each, "padding-top")),
        "under the lines",
      ).toEqual(["0px", "30px", "12px"]);
    },
    status: "holds",
  },
  {
    id: "DataList.layout.border-box",
    says: "padding on the list or on a part takes its space inside the width",
    about: "every part",
    fixture: listOf(
      { p: 16, w: 400 },
      { DataListItem: { p: 4 }, DataListItemLabel: { px: 16 }, DataListItemValue: { px: 16 } },
    ),
    assert: ({ at, root }) => {
      expect(root.getBoundingClientRect().width, "the list").toBeCloseTo(400, 0);
      expect(at(item).getBoundingClientRect().width, "the item").toBeCloseTo(368, 0);
      expect(at(label).getBoundingClientRect().width, "the label").toBeCloseTo(120, 0);
      expect(at(value).getBoundingClientRect().width, "the value").toBeCloseTo(232, 0);
    },
    status: "holds",
  },
  {
    id: "DataList.size.font",
    says: "size sets the font size and the line height, by the scales' keys or as a length",
    about: "prop size",
    fixture: listOf({ size: "lg" }),
    assert: ({ root, update }) => {
      expect(computed(root, "font-size"), "lg").toBe("18px");
      expect(computed(root, "line-height"), "its lines").toBe("28px");
      update({ size: 20 });
      expect(computed(root, "font-size"), "20").toBe("20px");
    },
    status: "holds",
  },
  {
    id: "DataList.variable.data-list-fz",
    says: "--data-list-fz is the font size",
    about: "variable --data-list-fz",
    fixture: listOf({ style: { "--data-list-fz": "21px" } }),
    assert: ({ root }) => {
      expect(computed(root, "font-size")).toBe("21px");
    },
    status: "holds",
  },
  {
    id: "DataList.variable.data-list-lh",
    says: "--data-list-lh is the line height",
    about: "variable --data-list-lh",
    fixture: listOf({ style: { "--data-list-lh": "33px" } }),
    assert: ({ root }) => {
      expect(computed(root, "line-height")).toBe("33px");
    },
    status: "holds",
  },
  {
    id: "DataList.variable.data-list-gap",
    says: "--data-list-gap is the space between two items",
    about: "variable --data-list-gap",
    fixture: listOf({ style: { "--data-list-gap": "9px" } }),
    assert: ({ root }) => {
      expect(computed(root, "row-gap")).toBe("9px");
    },
    status: "holds",
  },
  {
    id: "DataList.variable.data-list-label-width",
    says: "--data-list-label-width is the width of a label beside its value",
    about: "variable --data-list-label-width",
    fixture: listOf({ style: { "--data-list-label-width": "90px" } }),
    assert: ({ at }) => {
      expect(computed(at(label), "width")).toBe("90px");
    },
    status: "holds",
  },
  ...(
    [
      ["DataListItem", "DataList.Item", item, "div"],
      ["DataListItemLabel", "DataList.ItemLabel", label, "dt"],
      ["DataListItemValue", "DataList.ItemValue", value, "dd"],
    ] as const
  ).flatMap(([exported, member, address, element]) =>
    ([exported, member] as const).map((name): Entry => ({
      id: `DataList.export.${name.replace(".", "-")}` as ContractId,
      says: `${name} is a <${element}>`,
      about: `export ${name}`,
      fixture: unbuilt("DataList", {}, [
        name.endsWith("Item")
          ? unbuilt(name, {})
          : unbuilt("DataListItem", {}, [unbuilt(name, {})]),
      ]),
      assert: ({ at }) => {
        expect(at(address).localName).toBe(element);
      },
      status: "holds",
    })),
  ),
];

const statuses = { ...layoutStatuses, "static classes": "holds", renderRoot: undefined } as const;

const memberReference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const memberStatuses = {
  ...statuses,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const whole = memberSuite({
  component: "DataList",
  id: (area) => `DataList.${area}` as ContractId,
  reference,
  fixture: (props) => listOf(props),
  statuses,
});

const memberSuites = members.flatMap((name): MemberEntry[] => [
  ...memberSuite({
    component: name,
    id: (area) => `DataList.${partOf[name]}-${area}` as ContractId,
    reference: memberReference,
    fixture: (props) =>
      listOf(name === "DataListItemValue" ? { orientation: "vertical" } : {}, { [name]: props }),
    statuses: memberStatuses,
  }).map((entry) => onMember(name, members, entry)),
  outsideItsRoot(
    name,
    `DataList.${name.slice("DataList".length)}`,
    "DataList",
    `DataList.${partOf[name]}-context.outside` as ContractId,
  ),
]);

const membersCarry: MemberEntry = {
  id: "DataList.members.styles-api",
  says: "DataList: classes and styles reach its members by name, and unstyled takes their look off",
  about: "every part",
  fixture: listOf({
    classes: { item: "an-item", itemLabel: "a-label", itemValue: "a-value" },
    styles: { itemLabel: { opacity: "0.3" } },
  }),
  assert: ({ at, update }) => {
    expect(at(item).classList.contains("an-item"), "item").toBe(true);
    expect(at(label).classList.contains("a-label"), "itemLabel").toBe(true);
    expect(at(value).classList.contains("a-value"), "itemValue").toBe(true);
    expect(computed(at(label), "opacity"), "styles.itemLabel").toBe("0.3");
    update({ unstyled: true });
    expect(computed(at(item), "display"), "unstyled").toBe("block");
  },
  status: "holds",
};

export const dataListSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...entries, ...whole, ...memberSuites, membersCarry],
};
