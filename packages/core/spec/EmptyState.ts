import { expect } from "vite-plus/test";
import { computed, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  AnyNode,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: [
    "size",
    "align",
    "variant",
    "color",
    "title",
    "description",
    "icon",
    "withIndicatorBackground",
    "children",
  ],
  parts: ["root", "body", "indicator", "title", "description", "actions"],
  variables: [
    "--empty-state-indicator-size",
    "--empty-state-gap",
    "--empty-state-title-fz",
    "--empty-state-description-fz",
    "--empty-state-indicator-bg",
    "--empty-state-indicator-color",
  ],
  exports: [
    "EmptyStateIndicator",
    "EmptyStateTitle",
    "EmptyStateDescription",
    "EmptyStateActions",
    "EmptyState.Indicator",
    "EmptyState.Title",
    "EmptyState.Description",
    "EmptyState.Actions",
  ],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const members = [
  "EmptyStateTitle",
  "EmptyStateDescription",
  "EmptyStateActions",
  "EmptyStateIndicator",
] as const;

type Member = (typeof members)[number];

const partOf = {
  EmptyStateIndicator: "indicator",
  EmptyStateTitle: "title",
  EmptyStateDescription: "description",
  EmptyStateActions: "actions",
} as const satisfies Record<Member, string>;

type Given = Readonly<Partial<Record<Member, Props>>>;

const composed = (given: Given = {}): readonly AnyNode<Member>[] => [
  unbuilt("EmptyStateTitle", given.EmptyStateTitle ?? {}, "No orders"),
  unbuilt("EmptyStateDescription", given.EmptyStateDescription ?? {}, "None yet"),
  unbuilt("EmptyStateActions", given.EmptyStateActions ?? {}, "Refresh"),
  unbuilt("EmptyStateIndicator", given.EmptyStateIndicator ?? {}, "i"),
];

const composedOf = (props: Props = {}, given: Given = {}): Fixture =>
  unbuilt("EmptyState", { w: 400, ...props }, composed(given));

const short = (props: Props = {}): Fixture =>
  unbuilt("EmptyState", {
    w: 400,
    icon: "i",
    title: "No orders",
    description: "None yet",
    ...props,
  });

const { olive, salmon } = testColours;

const indicator = { of: "EmptyStateIndicator", part: "root" } as const;
const title = { of: "EmptyStateTitle", part: "root" } as const;
const description = { of: "EmptyStateDescription", part: "root" } as const;
const actions = { of: "EmptyStateActions", part: "root" } as const;
const body = { part: "body" } as const;

const textsOf = ({ all }: Pick<Rendered, "all">, address: typeof title | typeof indicator) =>
  all(address).map(({ textContent }) => textContent);

const boxOf = (element: HTMLElement) => element.getBoundingClientRect();

const middleOf = (element: HTMLElement) => {
  const { left, width } = boxOf(element);
  return left + width / 2;
};

const lengthsBySize = {
  xs: { icon: "32px", gap: "9px", title: "14px", description: "12px" },
  sm: { icon: "40px", gap: "12px", title: "16px", description: "14px" },
  md: { icon: "48px", gap: "15px", title: "18px", description: "14px" },
  lg: { icon: "60px", gap: "18px", title: "20px", description: "16px" },
  xl: { icon: "72px", gap: "24px", title: "24px", description: "18px" },
};

const lengthsOf = ({ root, at }: Pick<Rendered, "root" | "at">) => ({
  icon: computed(at(indicator), "font-size"),
  gap: computed(root, "row-gap"),
  title: computed(at(title), "font-size"),
  description: computed(at(description), "font-size"),
});

const entries: readonly Entry[] = [
  {
    id: "EmptyState.content.short",
    says: "icon, title and description are written in their own parts, the icon first and hidden from assistive technology, and title is no attribute",
    about: "prop title",
    fixture: short(),
    assert: async ({ root, at, axe }) => {
      expect(root.firstElementChild, "the icon").toBe(at(indicator));
      expect(at(indicator).getAttribute("aria-hidden"), "hidden").toBe("true");
      expect([...at(body).children], "the text").toEqual([at(title), at(description)]);
      expect(at(title).localName, "the title").toBe("div");
      expect(at(description).localName, "the description").toBe("p");
      expect(root.hasAttribute("title"), "the attribute").toBe(false);
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "EmptyState.content.missing",
    says: "a part whose prop holds nothing to show is not written, nor is the body when it would be empty, and 0 is something to show",
    about: "prop description",
    fixture: short({ icon: "", title: false, description: undefined }),
    assert: ({ root, all, update }) => {
      expect(root.children.length, "nothing").toBe(0);
      update({ title: 0 });
      expect(textsOf({ all }, title), "0").toEqual(["0"]);
      expect(all(indicator), "no icon").toEqual([]);
      expect(all(description), "no description").toEqual([]);
      update({ title: "", icon: "i" });
      expect(textsOf({ all }, indicator), "the icon alone").toEqual(["i"]);
      expect(root.children.length, "no body").toBe(1);
    },
    status: "holds",
  },
  {
    id: "EmptyState.content.children",
    says: "children follow the title and the description, and an Indicator among them is drawn before the text",
    about: "prop children",
    fixture: composedOf({ title: "First" }),
    assert: ({ root, at, all }) => {
      expect(textsOf({ all }, title), "the titles").toEqual(["First", "No orders"]);
      expect(root.firstElementChild, "the icon").toBe(at(indicator));
      expect(at(body).contains(at(indicator)), "in the body").toBe(false);
      expect(at(body).lastElementChild, "the actions").toBe(at(actions));
    },
    status: "holds",
  },
  {
    id: "EmptyState.content.icon-over-child",
    says: "icon takes the place of an Indicator among the children, of which the last is drawn, and gives it back when it goes",
    about: "prop icon",
    fixture: unbuilt("EmptyState", { w: 400, icon: "own" }, [
      unbuilt("EmptyStateIndicator", {}, "first"),
      ...composed(),
    ]),
    assert: ({ all, update }) => {
      expect(textsOf({ all }, indicator), "icon").toEqual(["own"]);
      update({ icon: undefined });
      expect(textsOf({ all }, indicator), "the child").toEqual(["i"]);
    },
    status: "holds",
  },
  {
    id: "EmptyState.indicator.named",
    says: "aria-hidden={false} with a role and a name lets assistive technology read the indicator",
    about: "part indicator",
    fixture: composedOf(
      {},
      { EmptyStateIndicator: { "aria-hidden": false, "aria-label": "Search", role: "img" } },
    ),
    assert: async ({ at, axe }) => {
      expect(at(indicator).getAttribute("aria-hidden")).not.toBe("true");
      expect(at(indicator).getAttribute("aria-label")).toBe("Search");
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "EmptyState.title.order",
    says: "order makes the title a heading of that level with the same look, and without it or with another number the title is a div",
    about: "part title",
    fixture: composedOf({}, { EmptyStateTitle: { order: 2 } }),
    assert: ({ at, update }) => {
      expect(at(title).localName).toBe("h2");
      expect(computed(at(title), "font-size"), "its size").toBe("18px");
      expect(computed(at(title), "margin-top"), "its margin").toBe("0px");
      update({ order: 7 }, members.indexOf("EmptyStateTitle") + 1);
      expect(at(title).localName, "no such level").toBe("div");
    },
    status: "holds",
  },
  {
    id: "EmptyState.align.center",
    says: "it stacks the icon and the text in the middle unless align is given",
    about: "prop align",
    fixture: composedOf(),
    assert: ({ root, at }) => {
      expect(root.dataset["align"], "data-align").toBe("center");
      expect(boxOf(at(indicator)).bottom, "above the text").toBeLessThan(boxOf(at(title)).top);
      for (const [name, address] of Object.entries({ indicator, title, description, actions })) {
        expect(middleOf(at(address)), name).toBeCloseTo(middleOf(root), 0);
      }
      expect(computed(at(title), "text-align"), "its lines").toBe("center");
    },
    status: "holds",
  },
  {
    id: "EmptyState.align.sides",
    says: "left and right put the icon on that side of the text, whose lines start or end beside it",
    about: "prop align",
    fixture: composedOf({ align: "left" }),
    assert: ({ root, at, update }) => {
      expect(root.dataset["align"], "data-align").toBe("left");
      expect(boxOf(at(indicator)).left, "the icon").toBeCloseTo(boxOf(root).left, 0);
      expect(boxOf(at(title)).left, "the title").toBeCloseTo(boxOf(at(indicator)).right + 15, 0);
      expect(boxOf(at(title)).top, "the same line").toBeCloseTo(boxOf(at(indicator)).top, 0);
      update({ align: "right" });
      expect(boxOf(at(indicator)).right, "the icon").toBeCloseTo(boxOf(root).right, 0);
      expect(boxOf(at(actions)).right, "the actions").toBeCloseTo(
        boxOf(at(indicator)).left - 15,
        0,
      );
      expect(computed(at(title), "text-align"), "its lines").toBe("end");
    },
    status: "holds",
  },
  {
    id: "EmptyState.align.right-to-left",
    says: "left puts the icon at the right in a right-to-left page",
    about: "prop align",
    fixture: { ...composedOf({ align: "left" }), pageDir: "rtl" },
    assert: ({ root, at }) => {
      expect(boxOf(at(indicator)).right, "the icon").toBeCloseTo(boxOf(root).right, 0);
      expect(boxOf(at(title)).right, "the title").toBeCloseTo(boxOf(at(indicator)).left - 15, 0);
    },
    status: "holds",
  },
  {
    id: "EmptyState.layout.long-text",
    says: "a word longer than the box breaks inside it, and the description is never wider than 512px",
    about: "part body",
    fixture: short({ w: 200, title: "o".repeat(80), description: "word ".repeat(100) }),
    assert: ({ root, at, update }) => {
      for (const [name, address] of Object.entries({ title, description })) {
        expect(boxOf(at(address)).width, name).toBeLessThanOrEqual(200);
      }
      expect(root.scrollWidth, "nothing sticks out").toBeLessThanOrEqual(200);
      update({ w: 900 });
      expect(boxOf(at(description)).width, "a wide box").toBeCloseTo(512, 0);
    },
    status: "holds",
  },
  {
    id: "EmptyState.size.scale",
    says: "each size from xs to xl sets the icon, the gap and the font sizes, and no size gives md's",
    about: "prop size",
    fixture: short(),
    assert: (rendered) => {
      expect(lengthsOf(rendered), "no size").toEqual(lengthsBySize.md);
      for (const [size, lengths] of Object.entries(lengthsBySize)) {
        rendered.update({ size });
        expect(lengthsOf(rendered), size).toEqual(lengths);
      }
    },
    status: "holds",
  },
  {
    id: "EmptyState.indicator.background",
    says: "withIndicatorBackground puts a round background of twice the icon's size behind it",
    about: "prop withIndicatorBackground",
    fixture: short(),
    assert: ({ at, update }) => {
      expect(at(indicator).hasAttribute("data-with-background"), "without it").toBe(false);
      update({ withIndicatorBackground: true });
      expect(at(indicator).hasAttribute("data-with-background"), "with it").toBe(true);
      expect(boxOf(at(indicator)).width, "its width").toBeCloseTo(96, 0);
      expect(boxOf(at(indicator)).height, "its height").toBeCloseTo(96, 0);
      expect(computed(at(indicator), "border-top-left-radius"), "its corners").toBe("50%");
    },
    status: "holds",
  },
  {
    id: "EmptyState.indicator.variant",
    says: "a variant paints the background in color whatever withIndicatorBackground says, and without one there is no data-variant",
    about: "prop variant",
    fixture: short({ withIndicatorBackground: false }),
    assert: ({ root, at, update }) => {
      expect(root.hasAttribute("data-variant"), "without one").toBe(false);
      for (const variant of ["filled", "light"]) {
        update({ variant });
        expect(root.dataset["variant"], "data-variant").toBe(variant);
        expect(at(indicator).hasAttribute("data-with-background"), variant).toBe(true);
      }
      const light = computed(at(indicator), "background-color");
      update({ variant: "filled" });
      expect(computed(at(indicator), "background-color"), "filled").not.toBe(light);
    },
    status: "holds",
  },
  {
    id: "EmptyState.indicator.color",
    says: "color paints the background of a variant, and changes nothing without one",
    about: "prop color",
    fixture: short({ variant: "filled", color: olive, withIndicatorBackground: true }),
    assert: ({ at, update }) => {
      expect(computed(at(indicator), "background-color"), "a CSS colour").toBe(olive);
      update({ variant: undefined, color: undefined });
      const colours = () =>
        ["color", "background-color"].map((property) => computed(at(indicator), property));
      const plain = colours();
      update({ color: "red" });
      expect(colours(), "no variant").toEqual(plain);
    },
    status: "holds",
  },
  {
    id: "EmptyState.content.nested",
    says: "an EmptyState inside another follows its own props",
    about: "every part",
    fixture: unbuilt("EmptyState", { size: "xl", align: "left", variant: "filled" }, [
      unbuilt("EmptyState", { title: "Inner", icon: "i" }),
    ]),
    assert: ({ at }) => {
      expect(computed(at(title), "font-size"), "its size").toBe("18px");
      expect(computed(at(title), "text-align"), "its lines").toBe("center");
      expect(at(indicator).hasAttribute("data-with-background"), "its background").toBe(false);
    },
    status: "holds",
  },
  ...(
    [
      ["indicator-size", "font-size", indicator, "41px"],
      ["indicator-bg", "background-color", indicator, salmon],
      ["indicator-color", "color", indicator, salmon],
      ["title-fz", "font-size", title, "21px"],
      ["description-fz", "font-size", description, "13px"],
      ["gap", "row-gap", body, "7px"],
    ] as const
  ).map(([name, property, address, value]): Entry => ({
    id: `EmptyState.variable.${name}`,
    says: `--empty-state-${name} is the ${property} of the ${"of" in address ? partOf[address.of] : "body"}`,
    about: `variable --empty-state-${name}`,
    fixture: short({
      withIndicatorBackground: true,
      vars: () => ({ root: { [`--empty-state-${name}`]: value } }),
    }),
    assert: ({ at }) => {
      expect(computed(at(address), property)).toBe(value);
    },
    status: "holds",
  })),
  ...(
    [
      ["Indicator", indicator, "div"],
      ["Title", title, "div"],
      ["Description", description, "p"],
      ["Actions", actions, "div"],
    ] as const
  ).flatMap(([member, address, element]) =>
    ([`EmptyState${member}`, `EmptyState.${member}`] as const).map((name): Entry => ({
      id: `EmptyState.export.${name.replace(".", "-")}` as ContractId,
      says: `${name} is a <${element}>`,
      about: `export ${name}`,
      fixture: unbuilt("EmptyState", {}, [unbuilt(name, {})]),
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

const whole = sharedSuite({
  component: "EmptyState",
  reference,
  fixture: (props) => composedOf(props),
  statuses: { ...layoutStatuses, variant: "Button 3", "static classes": "holds" },
});

const memberSuites = members.flatMap((name): MemberEntry[] => [
  ...memberSuite({
    component: name,
    id: (area) => `EmptyState.${partOf[name]}-${area}` as ContractId,
    reference: memberReference,
    fixture: (props) => composedOf({}, { [name]: props }),
    statuses: memberStatuses,
  }).map((entry) => onMember(name, members, entry)),
  outsideItsRoot(
    name,
    `EmptyState.${name.slice("EmptyState".length)}`,
    "EmptyState",
    `EmptyState.${partOf[name]}-context.outside` as ContractId,
  ),
]);

const membersCarry: MemberEntry = {
  id: "EmptyState.members.styles-api",
  says: "EmptyState: classes and styles reach its members by name, and unstyled takes their look off",
  about: "every part",
  fixture: composedOf({
    classes: {
      indicator: "an-indicator",
      title: "a-title",
      description: "a-description",
      actions: "some-actions",
    },
    styles: { title: { opacity: "0.3" } },
  }),
  assert: ({ at, update }) => {
    expect(at(indicator).classList.contains("an-indicator"), "indicator").toBe(true);
    expect(at(title).classList.contains("a-title"), "title").toBe(true);
    expect(at(description).classList.contains("a-description"), "description").toBe(true);
    expect(at(actions).classList.contains("some-actions"), "actions").toBe(true);
    expect(computed(at(title), "opacity"), "styles.title").toBe("0.3");
    update({ unstyled: true });
    expect(computed(at(actions), "display"), "unstyled").toBe("block");
  },
  status: "holds",
};

export const emptyStateSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...entries, ...whole, ...memberSuites, membersCarry],
};
