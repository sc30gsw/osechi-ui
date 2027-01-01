import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type {
  ContractId,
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
  props: [
    "active",
    "align",
    "alternate",
    "autoContrast",
    "bullet",
    "bulletSize",
    "color",
    "index",
    "lineActive",
    "lineVariant",
    "lineWidth",
    "opposite",
    "radius",
    "reverseActive",
    "title",
  ],
  parts: ["root", "item", "itemBody", "itemBullet", "itemContent", "itemOpposite", "itemTitle"],
  variables: [
    "--tl-bullet-size",
    "--tl-color",
    "--tl-contrast-color",
    "--tl-line-width",
    "--tl-radius",
    "--tli-border-style",
    "--tli-radius",
  ],
  exports: ["TimelineItem", "Timeline.Item"],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const itemOf = (props: Props = {}): Node<"TimelineItem"> =>
  unbuilt("TimelineItem", { title: "Ordered", ...props }, "At nine");

const three = (props: Props, ...given: readonly Props[]) =>
  unbuilt(
    "Timeline",
    { w: 400, ...props },
    [0, 1, 2].map((index) => itemOf(given[index])),
  );

const item = { of: "TimelineItem", part: "root" } as const;
const bullet = { of: "TimelineItem", part: "itemBullet" } as const;
const body = { of: "TimelineItem", part: "itemBody" } as const;
const opposite = { of: "TimelineItem", part: "itemOpposite" } as const;
const title = { of: "TimelineItem", part: "itemTitle" } as const;

type Drawn = Pick<Rendered, "all">;

const marksOf = ({ all }: Drawn, mark: string) =>
  all(item).map((each) => each.hasAttribute(`data-${mark}`));

const currentIn = ({ all }: Drawn) =>
  all(item).findIndex((each) => each.getAttribute("aria-current") === "step");

const boxOf = (element: Element | undefined) => {
  if (element === undefined) throw new Error("no such element");
  return element.getBoundingClientRect();
};

const lineOf = (element: Element | undefined) => {
  if (element === undefined) throw new Error("no such item");
  return getComputedStyle(element, "::before");
};

const given = (text: string) => () =>
  Object.assign(document.createElement("em"), { textContent: text });

const entries: readonly Entry[] = [
  {
    id: "Timeline.semantics.list",
    says: "it is a list of items, each with its title and its text, and has no accessibility violations",
    about: "every part",
    fixture: three({ active: 1 }, { bullet: "1", opposite: "Monday" }, { title: undefined }),
    assert: async ({ all, axe, root }) => {
      expect(root.getAttribute("role"), "the root").toBe("list");
      expect(all(item).map((each) => each.getAttribute("role"))).toEqual(Array(3).fill("listitem"));
      expect(all(title), "the titles").toHaveLength(2);
      expect(all(opposite), "the opposite texts").toHaveLength(1);
      expect(all(item)[0]?.hasAttribute("title"), "no title attribute").toBe(false);
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Timeline.active.reached",
    says: "the items up to active and the lines between them are reached, and the last of them is the current step",
    about: "prop active",
    fixture: three({}),
    assert: (rendered) => {
      const cases = [
        [undefined, [false, false, false], [false, false, false], -1],
        [0, [true, false, false], [false, false, false], 0],
        [1, [true, true, false], [true, false, false], 1],
        [5, [true, true, true], [true, true, true], -1],
      ] as const;
      for (const [active, items, lines, current] of cases) {
        rendered.update({ active });
        expect(marksOf(rendered, "active"), `items at ${active}`).toEqual(items);
        expect(marksOf(rendered, "line-active"), `lines at ${active}`).toEqual(lines);
        expect(currentIn(rendered), `the current one at ${active}`).toBe(current);
      }
    },
    status: "holds",
  },
  {
    id: "Timeline.active.reversed",
    says: "with reverseActive active counts from the last item, each with the line under it",
    about: "prop reverseActive",
    fixture: three({ reverseActive: true }),
    assert: (rendered) => {
      const cases = [
        [undefined, [false, false, false], -1],
        [0, [false, false, true], 2],
        [1, [false, true, true], 1],
      ] as const;
      for (const [active, reached, current] of cases) {
        rendered.update({ active });
        expect(marksOf(rendered, "active"), `items at ${active}`).toEqual(reached);
        expect(marksOf(rendered, "line-active"), `lines at ${active}`).toEqual(reached);
        expect(currentIn(rendered), `the current one at ${active}`).toBe(current);
      }
    },
    status: "holds",
  },
  {
    id: "Timeline.active.own",
    says: "active and lineActive of an item win over its place, for true and for false",
    about: "prop lineActive",
    fixture: three({ active: 1 }, { active: false }, { lineActive: true }, { active: true }),
    assert: (rendered) => {
      expect(marksOf(rendered, "active"), "active").toEqual([false, true, true]);
      expect(marksOf(rendered, "line-active"), "lineActive").toEqual([true, true, false]);
    },
    status: "holds",
  },
  {
    id: "Timeline.place.index",
    says: "an item stands at the place its index says",
    about: "prop index",
    fixture: three({ active: 0 }, { index: 2 }, {}, { index: 0 }),
    assert: (rendered) => {
      expect(marksOf(rendered, "active"), "active").toEqual([false, false, true]);
      expect(marksOf(rendered, "last"), "last").toEqual([true, false, false]);
      expect(marksOf(rendered, "first"), "first").toEqual([false, false, true]);
    },
    status: "holds",
  },
  {
    id: "Timeline.place.order",
    says: "an item takes the place it stands in among the items, also several inside one element, and nothing else is counted",
    about: "every part",
    fixture: unbuilt("Timeline", { active: 1 }, [
      itemOf(),
      unbuilt("Box", {}, "no item"),
      unbuilt("Box", {}, [itemOf(), itemOf()]),
      itemOf(),
    ]),
    assert: (rendered) => {
      const { all } = rendered;
      expect(marksOf(rendered, "active"), "active").toEqual([true, true, false, false]);
      expect(marksOf(rendered, "first"), "first").toEqual([true, false, false, false]);
      expect(marksOf(rendered, "last"), "last").toEqual([false, false, false, true]);
      expect(
        all(item).map((each) => each.getAttribute("aria-current")),
        "one current step",
      ).toEqual([null, "step", null, null]);
      expect(lineOf(all(item)[1]).display, "the line of the one inside").toBe("block");
      expect(lineOf(all(item)[3]).display, "no line under the last").toBe("none");
    },
    status: "holds",
  },
  {
    id: "Timeline.radius.nested",
    says: "the radius of an item stays off a Timeline inside it",
    about: "prop radius",
    fixture: unbuilt("Timeline", {}, [
      unbuilt("TimelineItem", { radius: "md" }, [
        unbuilt("Timeline", { radius: 3 }, [unbuilt("TimelineItem", { title: "Inside" })]),
      ]),
    ]),
    assert: ({ all }) => {
      expect(all(bullet).map((each) => computed(each, "border-top-left-radius"))).toEqual([
        "6px",
        "3px",
      ]);
    },
    status: "holds",
  },
  {
    id: "Timeline.layout.align",
    says: "the bullets stand on the side align says, with the texts turned to them",
    about: "prop align",
    fixture: three({}),
    assert: ({ all, root, update }) => {
      const first = () => [boxOf(all(bullet)[0]), boxOf(all(body)[0])] as const;
      expect(root.dataset.align, "left unless given").toBe("left");
      let [dot, text] = first();
      expect(dot.left, "at the left edge").toBeCloseTo(boxOf(root).left, 0);
      expect(text.left, "the text after it").toBeGreaterThanOrEqual(dot.right);
      update({ align: "right" });
      [dot, text] = first();
      expect(dot.right, "at the right edge").toBeCloseTo(boxOf(root).right, 0);
      expect(text.right, "the text before it").toBeLessThanOrEqual(dot.left);
      expect(computed(all(body)[0] ?? root, "text-align"), "turned to it").toBe("end");
      update({ dir: "rtl" });
      expect(boxOf(all(bullet)[0]).left, "from right to left").toBeCloseTo(boxOf(root).left, 0);
    },
    status: "holds",
  },
  {
    id: "Timeline.layout.opposite",
    says: "one opposite text puts every bullet in the middle, and alternate changes the two sides, read in the order they are seen",
    about: "prop alternate",
    fixture: three({}, { opposite: "Monday" }, { opposite: "Tuesday", alternate: true }),
    assert: ({ all, root, update }) => {
      const middle = boxOf(root).left + 200;
      for (const each of all(bullet)) {
        expect((boxOf(each).left + boxOf(each).right) / 2, "a bullet").toBeCloseTo(middle, 0);
      }
      const isBefore = (index: number) => boxOf(all(opposite)[index]).right <= middle;
      expect([isBefore(0), isBefore(1)], "left").toEqual([true, false]);
      const texts = () => all(item).map((each) => each.textContent);
      expect(texts().slice(0, 2), "their order").toEqual([
        "MondayOrderedAt nine",
        "OrderedAt nineTuesday",
      ]);
      update({ align: "right" });
      expect([isBefore(0), isBefore(1)], "right").toEqual([false, true]);
      update({ opposite: undefined }, 1);
      update({ opposite: undefined }, 2);
      expect(boxOf(all(bullet)[0]).right, "with none").toBeCloseTo(boxOf(root).right, 0);
    },
    status: "holds",
  },
  {
    id: "Timeline.look.theme-scale",
    says: "a theme's scale of 2 doubles the bullets and the line",
    about: "prop bulletSize",
    fixture: { ...three({}), provider: { props: { theme: { scale: 2 } } } },
    assert: ({ all }) => {
      const [first] = all(bullet);
      if (first === undefined) throw new Error("no bullet");
      expect(computed(first, "width"), "the bullet").toBe("40px");
      expect(computed(first, "border-top-width"), "its border").toBe("8px");
      expect(lineOf(all(item)[0]).borderInlineStartWidth, "the line").toBe("8px");
    },
    status: "holds",
  },
  {
    id: "Timeline.look.line",
    says: "lineVariant draws the line under its item, as wide as lineWidth, in the colour once it is reached",
    about: "prop lineVariant",
    fixture: three({ active: 1, lineWidth: 6 }, { lineVariant: "dashed" }),
    assert: ({ all }) => {
      const line = lineOf(all(item)[0]);
      expect(line.borderInlineStartStyle, "its style").toBe("dashed");
      expect(line.borderInlineStartWidth, "its width").toBe("6px");
      expect(line.borderInlineStartColor, "reached").toBe(
        computed(all(bullet)[0] ?? document.body, "border-top-color"),
      );
      expect(lineOf(all(item)[1]).borderInlineStartColor, "not reached").not.toBe(
        line.borderInlineStartColor,
      );
    },
    status: "holds",
  },
  {
    id: "Timeline.look.bullet",
    says: "radius, bulletSize and color set every bullet, and radius and color of an item its own",
    about: "prop bulletSize",
    fixture: three(
      { active: 2, bulletSize: 30, radius: 4, color: "green" },
      { bullet: "1" },
      { bullet: "2", radius: 8, color: "red" },
    ),
    assert: ({ all, root }) => {
      const [first = root, second = root] = all(bullet);
      expect([computed(first, "width"), computed(first, "border-top-left-radius")]).toEqual([
        "30px",
        "4px",
      ]);
      expect(computed(second, "border-top-left-radius"), "its own radius").toBe("8px");
      expect(computed(second, "background-color"), "its own colour").not.toBe(
        computed(first, "background-color"),
      );
    },
    status: "holds",
  },
  {
    id: "Timeline.look.auto-contrast",
    says: "autoContrast={false} makes what stands in a reached bullet the theme's white, of an item with its own colour too",
    about: "prop autoContrast",
    fixture: three(
      { active: 1, color: "yellow" },
      { bullet: "1" },
      { bullet: "2", color: "#ffff00" },
    ),
    assert: ({ all, root, update }) => {
      const colours = () =>
        all(bullet)
          .slice(0, 2)
          .map((each) => computed(each, "color"));
      const before = colours();
      update({ autoContrast: false });
      expect(new Set(colours()).size, "both the same").toBe(1);
      expect(computed(all(bullet)[1] ?? root, "color"), "not as before").not.toBe(before[1]);
    },
    status: "holds",
  },
  {
    id: "Timeline.item.bullet",
    says: "bullet takes an element too, and shows it in its part",
    about: "prop bullet",
    fixture: three({}, { bullet: given("1") }),
    assert: ({ all }) => {
      expect(all(bullet)[0]?.querySelector("em")?.textContent).toBe("1");
    },
    status: "holds",
  },
  {
    id: "Timeline.item.opposite",
    says: "opposite takes an element too, and shows it in its part",
    about: "prop opposite",
    fixture: three({}, { opposite: given("Monday") }),
    assert: ({ all }) => {
      expect(all(opposite)[0]?.querySelector("em")?.textContent).toBe("Monday");
    },
    status: "holds",
  },
  {
    id: "Timeline.item.title",
    says: "title takes an element too, and shows it in its part",
    about: "prop title",
    fixture: three({}, { title: given("Ordered at nine") }),
    assert: ({ all }) => {
      expect(all(title)[0]?.querySelector("em")?.textContent).toBe("Ordered at nine");
    },
    status: "holds",
  },
  {
    id: "Timeline.color.reached",
    says: "color paints what is reached, and an item can have its own",
    about: "prop color",
    fixture: three({ active: 1, color: "rgb(1, 2, 3)" }, {}, { color: "rgb(4, 5, 6)" }),
    assert: ({ all, root }) => {
      const colours = all(bullet).map((each) => computed(each, "border-top-color"));
      expect(colours.slice(0, 2), "the reached ones").toEqual(["rgb(1, 2, 3)", "rgb(4, 5, 6)"]);
      expect(colours[2], "the one not reached").not.toBe("rgb(1, 2, 3)");
      expect(lineOf(all(item)[0]).borderInlineStartColor, "the line").toBe("rgb(1, 2, 3)");
      expect(root.style.color, "the root's own text").toBe("");
    },
    status: "holds",
  },
  {
    id: "Timeline.line-width.width",
    says: "lineWidth is the width of the lines and of the edge of a bullet",
    about: "prop lineWidth",
    fixture: three({ lineWidth: 6 }),
    assert: ({ all, root }) => {
      expect(lineOf(all(item)[0]).borderInlineStartWidth, "a line").toBe("6px");
      expect(computed(all(bullet)[0] ?? root, "border-top-width"), "a bullet").toBe("6px");
    },
    status: "holds",
  },
  {
    id: "Timeline.radius.bullet",
    says: "radius rounds the bullets, and an item can have its own",
    about: "prop radius",
    fixture: three({ radius: 3 }, {}, { radius: 5 }),
    assert: ({ all }) => {
      expect(all(bullet).map((each) => computed(each, "border-top-left-radius"))).toEqual([
        "3px",
        "5px",
        "3px",
      ]);
    },
    status: "holds",
  },
  {
    id: "Timeline.variable.tl-bullet-size",
    says: "--tl-bullet-size is the size of a bullet",
    about: "variable --tl-bullet-size",
    fixture: three({ active: 0, style: { "--tl-bullet-size": "31px" } }),
    assert: ({ all, root }) => {
      expect(computed(all(bullet)[0] ?? root, "width")).toBe("31px");
    },
    status: "holds",
  },
  {
    id: "Timeline.variable.tl-color",
    says: "--tl-color is the colour of what is reached",
    about: "variable --tl-color",
    fixture: three({ active: 0, style: { "--tl-color": "rgb(1, 2, 3)" } }),
    assert: ({ all, root }) => {
      expect(computed(all(bullet)[0] ?? root, "border-top-color")).toBe("rgb(1, 2, 3)");
    },
    status: "holds",
  },
  {
    id: "Timeline.variable.tl-contrast-color",
    says: "--tl-contrast-color is the colour of what stands in a reached bullet",
    about: "variable --tl-contrast-color",
    fixture: three(
      { active: 0, style: { "--tl-contrast-color": "rgb(1, 2, 3)" } },
      { bullet: "1" },
    ),
    assert: ({ all, root }) => {
      expect(computed(all(bullet)[0] ?? root, "color")).toBe("rgb(1, 2, 3)");
    },
    status: "holds",
  },
  {
    id: "Timeline.variable.tl-line-width",
    says: "--tl-line-width is the width of the lines",
    about: "variable --tl-line-width",
    fixture: three({ active: 0, style: { "--tl-line-width": "7px" } }),
    assert: ({ all }) => {
      expect(lineOf(all(item)[0]).borderInlineStartWidth).toBe("7px");
    },
    status: "holds",
  },
  {
    id: "Timeline.variable.tl-radius",
    says: "--tl-radius is the corners of the bullets",
    about: "variable --tl-radius",
    fixture: three({ active: 0, style: { "--tl-radius": "2px" } }),
    assert: ({ all, root }) => {
      expect(computed(all(bullet)[0] ?? root, "border-top-left-radius")).toBe("2px");
    },
    status: "holds",
  },
  {
    id: "Timeline.variable.tli-border-style",
    says: "--tli-border-style is how the line of an item is drawn",
    about: "variable --tli-border-style",
    fixture: three({}, { style: { "--tli-border-style": "dotted" } }),
    assert: ({ all }) => {
      expect(lineOf(all(item)[0]).borderInlineStartStyle).toBe("dotted");
    },
    status: "holds",
  },
  {
    id: "Timeline.variable.tli-radius",
    says: "--tli-radius is the corners of the bullet of an item",
    about: "variable --tli-radius",
    fixture: three({}, { style: { "--tli-radius": "2px" } }),
    assert: ({ all, root }) => {
      expect(computed(all(bullet)[0] ?? root, "border-top-left-radius")).toBe("2px");
    },
    status: "holds",
  },
  ...(["TimelineItem", "Timeline.Item"] as const).map((name): Entry => ({
    id: `Timeline.export.${name.replace(".", "-")}` as ContractId,
    says: `${name} is an item of the list`,
    about: `export ${name}`,
    fixture: unbuilt("Timeline", {}, [unbuilt(name, {}, "At nine")]),
    assert: ({ at }) => {
      expect(at(item).getAttribute("role")).toBe("listitem");
    },
    status: "holds",
  })),
];

const statuses = { ...layoutStatuses, "static classes": "holds", renderRoot: undefined } as const;

const itemReference = {
  props: [],
  parts: ["root", "itemBody", "itemBullet", "itemContent", "itemOpposite", "itemTitle"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const listOf = (props: Props, given: Props = {}) =>
  unbuilt("Timeline", props, [itemOf({ bullet: "1", opposite: "Monday", ...given })]);

const whole = memberSuite({
  component: "Timeline",
  id: (area) => `Timeline.${area}` as ContractId,
  reference,
  fixture: (props) => listOf(props),
  statuses,
});

const itemSuite: readonly MemberEntry[] = [
  ...memberSuite({
    component: "TimelineItem",
    id: (area) => `Timeline.item-${area}` as ContractId,
    reference: itemReference,
    fixture: (props) => listOf({}, props),
    statuses,
  })
    .filter(({ id }) => id !== "Timeline.item-root.others")
    .map((entry) => onMember("TimelineItem", ["TimelineItem"], entry)),
  {
    id: "Timeline.item-root.others",
    says: "TimelineItem: an attribute it does not read, such as data-given, and id land on the root, and title is its heading",
    about: "every part",
    fixture: listOf({}, { "data-given": "given", id: "spec-id", title: "Hint" }),
    assert: ({ at }) => {
      expect(at(item).dataset.given, "data-given").toBe("given");
      expect(at(item).id, "id").toBe("spec-id");
      expect(at(item).hasAttribute("title"), "title").toBe(false);
      expect(at(title).textContent, "its heading").toBe("Hint");
    },
    status: "holds",
  },
  outsideItsRoot(
    "TimelineItem",
    "Timeline.Item",
    "Timeline",
    "Timeline.item-context.outside" as ContractId,
  ),
];

export const timelineSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...entries, ...whole, ...itemSuite],
};
