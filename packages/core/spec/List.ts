import { expect } from "vite-plus/test";
import { computed, testColours, unbuilt } from "#/spec/fixtures.ts";
import {
  type Children,
  type Fixture,
  type FunctionEntry,
  type FunctionSpec,
  type Node,
  type Props,
  type Reference,
  type Rendered,
  Reread,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, rootPromises, seenFrom } from "#/spec/system-props.ts";

const reference = {
  props: [
    "type",
    "start",
    "reversed",
    "listStyleType",
    "icon",
    "center",
    "spacing",
    "size",
    "withPadding",
    "mod",
    "style",
  ],
  parts: ["root", "item", "itemWrapper", "itemIcon", "itemLabel"],
  variables: ["--list-fz", "--list-lh", "--list-spacing"],
  exports: ["List.Item"],
  polymorphic: false,
} as const satisfies Reference;

const { salmon, olive } = testColours;

const holds = { about: "part item", status: "holds" } as const;
const item = { part: "item" } as const;
const icon = { part: "itemIcon" } as const;
const wrapper = { part: "itemWrapper" } as const;

const itemOf = (props: Props = {}, children: Children = "Item"): Node<"ListItem"> =>
  unbuilt("ListItem", props, children);

const listOf = (props: Props, children: Fixture["children"]): Node<"List"> =>
  unbuilt("List", props, children);

const plain = (props: Props = {}): Node<"List"> => listOf(props, [itemOf(), itemOf(), itemOf()]);

const withIcon = (props: Props = {}): Node<"List"> => listOf(props, [itemOf({ icon: "+" })]);

const nestedIn = (outer: Props, inner: Props = {}): Node<"List"> =>
  listOf(outer, [itemOf({}, [listOf(inner, [itemOf(), itemOf()])]), itemOf()]);

const span = (text: string) => () => {
  const element = document.createElement("span");
  element.textContent = text;
  return element;
};

const marginsOf = (items: readonly Element[]) => items.map((each) => computed(each, "margin-top"));
const startOf = (element: Element) => computed(element, "padding-inline-start");
const markerOf = (element: Element) => computed(element, "list-style-type");
const type = (element: Element) => [
  computed(element, "font-size"),
  computed(element, "line-height"),
];
const innerList = ({ all }: Rendered) => all({ part: "root" })[1] as HTMLElement;
const iconsOf = ({ all }: Rendered) =>
  all(item).map((each) => {
    const drawn = each.querySelector(':scope > div > [class*="itemIcon"]');
    return each.hasAttribute("data-with-icon") ? (drawn?.textContent ?? "no part") : null;
  });

const fixedOnTheItem = (list: Fixture): Fixture => {
  const { withProps } = list;
  const items: unknown = "children" in list ? list.children : undefined;
  if (withProps === undefined || !Array.isArray(items)) return list;
  const children: unknown = items.map((each: object) => ({ ...each, withProps }));
  const itself: object = list;
  return { ...itself, withProps: undefined, children } as Fixture;
};

const sharedByTheItem = memberSuite({
  component: "ListItem",
  id: (area) => `List.item.${area.replace(".", "-")}`,
  reference: {
    props: [],
    parts: ["root", "itemWrapper", "itemIcon", "itemLabel"],
    variables: [],
    exports: [],
    polymorphic: false,
  },
  fixture: (props) => listOf({}, [itemOf({ icon: "+", ...props })]),
  statuses: { ...layoutStatuses, "static classes": "holds" },
}).map((entry): MemberEntry => ({
  ...entry,
  fixture: fixedOnTheItem(entry.fixture),
  assert: (rendered) => entry.assert(seenFrom("ListItem", 1, rendered)),
}));

const itemEntries: readonly FunctionEntry<typeof reference>[] = [
  ...sharedByTheItem,
  {
    ...holds,
    id: "List.item.children",
    says: "an item is an li that holds its children in its label, a div, so a block such as another list is valid in it",
    fixture: listOf({}, [itemOf({}, "Water the seeds")]),
    assert: ({ at }) => {
      expect(at(item).localName, "element").toBe("li");
      expect(at({ part: "itemLabel" }).localName, "the label's element").toBe("div");
      expect(at({ part: "itemLabel" }).textContent, "label").toBe("Water the seeds");
    },
  },
  {
    ...holds,
    id: "List.item.value",
    says: "value given to an item of an ordered list is the item's number",
    fixture: listOf({ type: "ordered" }, [itemOf({ value: 5 })]),
    assert: ({ at }) => {
      expect((at(item) as HTMLLIElement).value, "value").toBe(5);
    },
  },
  {
    ...holds,
    id: "List.item.icon",
    says: "an item's icon stands before its label, level with its middle, in place of its marker, and writes data-with-icon",
    fixture: listOf({}, [itemOf({ icon: "+", styles: { itemIcon: { "font-size": "40px" } } })]),
    assert: ({ at, all, update }) => {
      expect(at(item).hasAttribute("data-with-icon"), "data-with-icon").toBe(true);
      expect(markerOf(at(item)), "marker").toBe("none");
      const label = at({ part: "itemLabel" }).getBoundingClientRect();
      const drawn = at(icon).getBoundingClientRect();
      expect(label.left - drawn.right, "space between").toBe(12);
      const middles = [drawn, label].map(({ top, bottom }) => (top + bottom) / 2);
      expect(Math.abs((middles[0] ?? 0) - (middles[1] ?? 0)), "middles apart").toBeLessThan(0.6);
      update({ icon: undefined }, 1);
      expect(at(item).hasAttribute("data-with-icon"), "data-with-icon with none").toBe(false);
      expect(markerOf(at(item)), "marker with none").toBe("disc");
      expect(all(icon), "part with none").toEqual([]);
    },
  },
  {
    ...holds,
    id: "List.item.long-text",
    says: "a text longer than the list wraps beside its icon and not under it",
    fixture: listOf({ w: 200 }, [
      itemOf({ icon: "+" }, "Water the seeds twice a day until the first leaves show"),
    ]),
    assert: ({ root, at }) => {
      const label = at({ part: "itemLabel" }).getBoundingClientRect();
      expect(label.height, "height of the label").toBeGreaterThan(24);
      expect(label.left, "left of the label").toBeGreaterThan(
        at(icon).getBoundingClientRect().right,
      );
      expect(label.right, "right of the label").toBeLessThanOrEqual(
        root.getBoundingClientRect().right,
      );
    },
  },
  {
    ...holds,
    id: "List.item.icon-rtl",
    says: "in a right-to-left page the marker's room and the icon stand at the right",
    fixture: { ...listOf({}, [itemOf({ icon: "+" })]), pageDir: "rtl" },
    assert: ({ root, at }) => {
      expect(computed(root, "padding-right"), "room at the right").toBe("24px");
      expect(at(icon).getBoundingClientRect().left, "left of the icon").toBeGreaterThan(
        at({ part: "itemLabel" }).getBoundingClientRect().right,
      );
    },
  },
  {
    ...holds,
    id: "List.item.from-list",
    says: "classes, styles, vars and attributes given to the List for an item and its parts reach each item, under the item's own",
    fixture: listOf(
      {
        classes: { item: "from-the-list", itemLabel: "label-from-the-list" },
        styles: { item: { color: olive, "outline-color": olive } },
        vars: () => ({ item: { "--spec-given": "3px" } }),
        attributes: { item: { "data-given": "list", title: "Hint" } },
      },
      [
        itemOf(),
        itemOf({
          classes: { root: "own" },
          styles: { root: { color: salmon } },
          attributes: { root: { "data-given": "own" } },
        }),
      ],
    ),
    assert: ({ all }) => {
      const read = all(item).map((each) => [
        each.classList.contains("from-the-list"),
        each.classList.contains("own"),
        computed(each, "color"),
        computed(each, "outline-color"),
        computed(each, "--spec-given"),
        each.getAttribute("data-given"),
        each.title,
      ]);
      expect(read, "what each item carries").toEqual([
        [true, false, olive, olive, "3px", "list", "Hint"],
        [true, true, salmon, olive, "3px", "own", "Hint"],
      ]);
      for (const label of all({ part: "itemLabel" })) {
        expect(label.classList.contains("label-from-the-list"), "class of the label").toBe(true);
      }
    },
  },
  {
    ...holds,
    id: "List.item.unstyled-from-list",
    says: "unstyled given to the List drops the look of its items too, and leaves their data attributes",
    fixture: listOf({ unstyled: true, spacing: 10 }, [itemOf({ icon: "+" }), itemOf()]),
    assert: ({ at, all }) => {
      expect(marginsOf(all(item)), "space between").toEqual(["0px", "0px"]);
      expect(computed(at(wrapper), "display"), "wrapper").toBe("block");
      expect(computed(at(icon), "margin-right"), "space after the icon").toBe("0px");
      expect(markerOf(at(item)), "marker").toBe("disc");
      expect(at(item).hasAttribute("data-with-icon"), "data-with-icon").toBe(true);
    },
  },
  {
    ...holds,
    id: "List.item.style-over-own",
    says: "style wins over an item's own space, line height and marker",
    fixture: listOf({ spacing: 10 }, [
      itemOf(),
      itemOf({
        icon: "+",
        style: { "margin-top": "3px", "line-height": "30px", "list-style-type": "square" },
      }),
    ]),
    assert: ({ all }) => {
      const second = all(item)[1] as HTMLElement;
      expect(computed(second, "margin-top"), "space").toBe("3px");
      expect(computed(second, "line-height"), "line height").toBe("30px");
      expect(markerOf(second), "marker").toBe("square");
    },
  },
  {
    ...holds,
    id: "List.item.mod-over-switches",
    says: "a mod given to an item writes over data-with-icon and data-centered",
    fixture: listOf({ center: true }, [
      itemOf({ icon: "+", mod: { withIcon: "mod", centered: "mod" } }),
    ]),
    assert: ({ at }) => {
      expect(at(item).getAttribute("data-with-icon"), "data-with-icon").toBe("mod");
      expect(at(item).getAttribute("data-centered"), "data-centered").toBe("mod");
    },
  },
];

export const listSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "List",
      reference,
      fixture: withIcon,
      statuses: { ...layoutStatuses, vars: "holds", "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("List", withIcon),
    {
      id: "List.type.element",
      says: 'type="ordered" renders an ol, and type="unordered", or nothing, a ul, each with its items',
      about: "prop type",
      fixture: unbuilt("Box", {}, [plain({ type: "ordered" })]),
      assert: ({ root, all, update }) => {
        const shown = () => [
          root.firstElementChild?.localName,
          all({ of: "ListItem", part: "root" })
            .map((each) => each.textContent)
            .join(),
        ];
        expect(shown(), "ordered").toEqual(["ol", "Item,Item,Item"]);
        update({ type: "unordered" }, 1);
        expect(shown(), "unordered").toEqual(["ul", "Item,Item,Item"]);
        update({ type: undefined }, 1);
        expect(shown(), "not given").toEqual(["ul", "Item,Item,Item"]);
      },
      status: "holds",
    },
    {
      id: "List.type.markers",
      says: "an ordered list numbers its items, and an unordered one gives them a disc, or a circle in a list inside another",
      about: "prop type",
      fixture: nestedIn({}),
      assert: (rendered) => {
        expect(markerOf(rendered.root), "unordered").toBe("disc");
        expect(markerOf(innerList(rendered)), "inside another").toBe("circle");
        rendered.update({ type: "ordered" }, 2);
        expect(markerOf(innerList(rendered)), "ordered").toBe("decimal");
      },
      status: "holds",
    },
    {
      id: "List.ordered.start",
      says: "start is the number of the first item of an ordered list, 0 included, and with none it is 1",
      about: "prop start",
      fixture: plain({ type: "ordered", start: 5 }),
      assert: ({ root, update }) => {
        const start = () => [root.getAttribute("start"), (root as HTMLOListElement).start];
        expect(start(), "5").toEqual(["5", 5]);
        update({ start: 0 });
        expect(start(), "0").toEqual(["0", 0]);
        update({ start: undefined });
        expect(start(), "not given").toEqual([null, 1]);
      },
      status: "holds",
    },
    {
      id: "List.ordered.reversed",
      says: "reversed numbers the items of an ordered list down, and false or nothing up",
      about: "prop reversed",
      fixture: plain({ type: "ordered", reversed: true }),
      assert: ({ root, update }) => {
        const reversed = () => (root as HTMLOListElement).reversed;
        expect(reversed(), "true").toBe(true);
        update({ reversed: false });
        expect(reversed(), "false").toBe(false);
        expect(root.hasAttribute("reversed"), "attribute for false").toBe(false);
        update({ reversed: true });
        update({ reversed: undefined });
        expect(reversed(), "not given").toBe(false);
      },
      status: "holds",
    },
    {
      id: "List.marker.list-style-type",
      says: "listStyleType sets the marker of the items over the one of type and is written to data-type, and with none the list has the one of type and no data-type",
      about: "prop listStyleType",
      fixture: plain({ type: "ordered", listStyleType: "lower-roman" }),
      assert: ({ root, at, update }) => {
        expect(markerOf(at(item)), "marker").toBe("lower-roman");
        expect(root.getAttribute("data-type"), "data-type").toBe("lower-roman");
        update({ listStyleType: undefined });
        expect(markerOf(at(item)), "marker not given").toBe("decimal");
        expect(root.hasAttribute("data-type"), "data-type not given").toBe(false);
      },
      status: "holds",
    },
    {
      id: "List.marker.none",
      says: 'listStyleType="none" takes away the marker and its room',
      about: "prop listStyleType",
      fixture: plain({ listStyleType: "none" }),
      assert: ({ root, at }) => {
        expect(markerOf(at(item)), "marker").toBe("none");
        expect(startOf(root), "room").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "List.marker.over-style",
      says: "listStyleType wins over a list-style-type in style, which holds where listStyleType is not given",
      about: "prop style",
      fixture: plain({ listStyleType: "square", style: { "list-style-type": "circle" } }),
      assert: ({ root, update }) => {
        expect(markerOf(root), "both").toBe("square");
        update({ listStyleType: undefined });
        expect(markerOf(root), "style alone").toBe("circle");
      },
      status: "holds",
    },
    {
      id: "List.icon.every-item",
      says: "icon given a function stands before every item in place of its marker and the marker's room, one made for each item, and writes data-type none",
      about: "prop icon",
      fixture: plain({ icon: span("→"), listStyleType: "square" }),
      assert: (rendered) => {
        const { root, all, update } = rendered;
        expect(iconsOf(rendered), "icons").toEqual(["→", "→", "→"]);
        expect(new Set(all(icon).map((each) => each.firstElementChild)).size, "made").toBe(3);
        expect(all(item).map(markerOf), "markers").toEqual(["none", "none", "none"]);
        expect(root.getAttribute("data-type"), "data-type").toBe("none");
        expect(startOf(root), "room").toBe("0px");
        update({ icon: undefined });
        expect(iconsOf(rendered), "icons with none").toEqual([null, null, null]);
        expect(all(item).map(markerOf), "markers with none").toEqual([
          "square",
          "square",
          "square",
        ]);
        expect(startOf(root), "room with none").toBe("24px");
      },
      status: "holds",
    },
    {
      id: "List.icon.kept",
      says: "the elements the function made stay, with their focus, when a signal the icon expression reads changes and gives the same function",
      about: "prop icon",
      fixture: plain({ icon: new Reread(() => document.createElement("button")) }),
      assert: ({ root, at, all, update }) => {
        const made = () => all(icon).map((each) => each.firstElementChild);
        const before = made();
        const focused = at(icon).querySelector("button");
        focused?.focus();
        update({ center: true });
        expect(root.querySelectorAll("[data-centered]").length, "centred").toBe(3);
        expect(
          made().map((each, place) => each === before[place]),
          "the same elements",
        ).toEqual([true, true, true]);
        expect(document.activeElement === focused, "its focus").toBe(true);
      },
      status: "holds",
    },
    {
      id: "List.icon.nothing-made",
      says: "a function that returns nothing takes the markers away and leaves each item an empty icon part",
      about: "prop icon",
      fixture: plain({ icon: () => null }),
      assert: (rendered) => {
        expect(iconsOf(rendered), "icons").toEqual(["", "", ""]);
        expect(rendered.all(item).map(markerOf), "markers").toEqual(["none", "none", "none"]);
      },
      status: "holds",
    },
    {
      id: "List.icon.item-over-list",
      says: "an item's own icon stands in place of the list's, which comes back when the item has none",
      about: "prop icon",
      fixture: listOf({ icon: span("→") }, [itemOf(), itemOf({ icon: "•" })]),
      assert: (rendered) => {
        expect(iconsOf(rendered), "own icon").toEqual(["→", "•"]);
        rendered.update({ icon: undefined }, 2);
        expect(iconsOf(rendered), "no icon of its own").toEqual(["→", "→"]);
      },
      status: "holds",
    },
    {
      id: "List.icon.text",
      says: "icon given a text or a number, 0 included, shows it, and null, a boolean or an empty text leaves the markers",
      about: "prop icon",
      fixture: plain(),
      assert: (rendered) => {
        for (const [given, shown] of [
          ["→", "→"],
          [0, "0"],
          [null, null],
          [true, null],
          [false, null],
          ["", null],
        ] as const) {
          rendered.update({ icon: given });
          expect(iconsOf(rendered), JSON.stringify(given)).toEqual([shown, shown, shown]);
          expect(rendered.root.getAttribute("data-type"), `data-type for ${given}`).toBe(
            shown === null ? null : "none",
          );
        }
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "List.icon.nested",
      says: "a list inside an item of a list with icons has its own markers and no icon",
      about: "prop icon",
      fixture: nestedIn({ icon: span("→") }),
      assert: (rendered) => {
        expect(iconsOf(rendered), "icons").toEqual(["→", null, null, "→"]);
        expect(markerOf(rendered.all(item)[1] as HTMLElement), "marker inside").toBe("circle");
        expect(startOf(innerList(rendered)), "room inside").toBe("24px");
      },
      status: "holds",
    },
    {
      id: "List.center.line-height",
      says: "center writes data-centered on each item and gives it a line height of 1, and false or nothing takes both back",
      about: "prop center",
      fixture: plain({ center: true }),
      assert: ({ all, update }) => {
        const read = () =>
          all(item).map((each) => [
            each.hasAttribute("data-centered"),
            computed(each, "line-height"),
          ]);
        expect(read(), "true").toEqual([1, 2, 3].map(() => [true, "16px"]));
        update({ center: false });
        expect(read(), "false").toEqual([1, 2, 3].map(() => [false, "24px"]));
        update({ center: true });
        update({ center: undefined });
        expect(read(), "not given").toEqual([1, 2, 3].map(() => [false, "24px"]));
      },
      status: "holds",
    },
    {
      id: "List.spacing.scale",
      says: "spacing puts each step of the spacing scale between the items, none before the first, and with none there is no space",
      about: "prop spacing",
      fixture: plain(),
      assert: ({ all, update }) => {
        expect(marginsOf(all(item)), "not given").toEqual(["0px", "0px", "0px"]);
        for (const [spacing, space] of [
          ["xs", "8px"],
          ["sm", "12px"],
          ["md", "16px"],
          ["lg", "20px"],
          ["xl", "32px"],
        ] as const) {
          update({ spacing });
          expect(marginsOf(all(item)), spacing).toEqual(["0px", space, space]);
        }
      },
      status: "holds",
    },
    {
      id: "List.spacing.value",
      says: "spacing takes a number as pixels and a CSS length",
      about: "variable --list-spacing",
      fixture: plain(),
      assert: ({ all, update }) => {
        for (const [spacing, space] of [
          [10, "10px"],
          [0, "0px"],
          ["1.5rem", "24px"],
          ["calc(1rem + 2px)", "18px"],
        ] as const) {
          update({ spacing });
          expect(marginsOf(all(item)), String(spacing)).toEqual(["0px", space, space]);
        }
      },
      status: "holds",
    },
    {
      id: "List.spacing.nested",
      says: "a list inside another takes the outer one's spacing, above its first item as well, and its own over it",
      about: "prop spacing",
      fixture: nestedIn({ spacing: 10 }),
      assert: (rendered) => {
        const { all, root, update } = rendered;
        const lists = () => marginsOf([root, innerList(rendered)]);
        expect(marginsOf(all(item)), "outer").toEqual(["0px", "0px", "10px", "10px"]);
        expect(lists(), "the lists").toEqual(["0px", "10px"]);
        update({ spacing: 4 }, 2);
        expect(marginsOf(all(item)), "own").toEqual(["0px", "0px", "4px", "10px"]);
        expect(lists(), "the lists, own").toEqual(["0px", "4px"]);
        update({ spacing: undefined }, 2);
        update({ spacing: undefined });
        expect(lists(), "the lists, none").toEqual(["0px", "0px"]);
      },
      status: "holds",
      decision: "Q586",
    },
    {
      id: "List.spacing.in-another-item",
      says: "a list in an item of a list that is not a List has no space above it",
      about: "prop spacing",
      fixture: unbuilt("Box", { component: "ul" }, [
        unbuilt("Box", { component: "li" }, [listOf({ spacing: 10 }, [itemOf(), itemOf()])]),
      ]),
      assert: ({ root }) => {
        const inner = root.querySelector("li > ul");
        if (inner === null) throw new Error("the list is missing");
        expect(marginsOf([inner, ...inner.children])).toEqual(["0px", "0px", "10px"]);
      },
      status: "holds",
      decision: "Q586",
    },
    {
      id: "List.spacing.in-a-portal",
      says: "a list that an item renders elsewhere on the page has no space above it",
      about: "prop spacing",
      fixture: listOf({ spacing: 10 }, [
        itemOf({}, [
          unbuilt("Affix", { portalProps: { reuseTargetNode: false } }, [
            listOf({ spacing: 4 }, [itemOf(), itemOf()]),
          ]),
        ]),
      ]),
      assert: ({ root }) => {
        const elsewhere = [...document.querySelectorAll("ul")].filter(
          (list) => !root.contains(list),
        );
        expect(marginsOf(elsewhere), "the list elsewhere").toEqual(["0px"]);
      },
      status: "holds",
      decision: "Q586",
    },
    {
      id: "List.size.scale",
      says: "size takes each step's font size and line height, and with none those of md",
      about: "prop size",
      fixture: plain(),
      assert: ({ root, at, update }) => {
        expect(type(root), "not given").toEqual(["16px", "24px"]);
        for (const [size, expected] of [
          ["xs", ["12px", "16px"]],
          ["sm", ["14px", "20px"]],
          ["md", ["16px", "24px"]],
          ["lg", ["18px", "28px"]],
          ["xl", ["20px", "28px"]],
        ] as const) {
          update({ size });
          expect(type(at(item)), size).toEqual(expected);
          expect(root.getAttribute("data-size"), "data-size").toBe(size);
        }
      },
      status: "holds",
    },
    {
      id: "List.size.number",
      says: "size given a number or a CSS length sets the font size and the line height to it, and writes no data-size",
      about: "variable --list-lh",
      fixture: plain({ size: 20 }),
      assert: ({ root, update }) => {
        expect(type(root), "a number").toEqual(["20px", "20px"]);
        expect(root.hasAttribute("data-size"), "data-size").toBe(false);
        update({ size: "1.5rem" });
        expect(type(root), "a length").toEqual(["24px", "24px"]);
      },
      status: "holds",
    },
    {
      id: "List.size.nested",
      says: "a list inside another has the size of its own prop, md with none, and not the outer one's",
      about: "variable --list-fz",
      fixture: nestedIn({ size: "xs" }),
      assert: (rendered) => {
        expect(type(innerList(rendered)), "size").toEqual(["16px", "24px"]);
      },
      status: "holds",
    },
    {
      id: "List.padding.with-padding",
      says: "withPadding sets the list the md spacing further in and writes data-with-padding, and false takes both back",
      about: "prop withPadding",
      fixture: plain({ withPadding: true }),
      assert: ({ root, update }) => {
        expect(startOf(root), "true").toBe("40px");
        expect(root.hasAttribute("data-with-padding"), "data-with-padding").toBe(true);
        update({ withPadding: false });
        expect(startOf(root), "false").toBe("24px");
        expect(root.hasAttribute("data-with-padding"), "attribute for false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "List.padding.no-marker",
      says: "withPadding sets a list with icons, or with no markers, the md spacing in",
      about: "prop withPadding",
      fixture: plain({ withPadding: true, icon: "→" }),
      assert: ({ root, update }) => {
        expect(startOf(root), "icons").toBe("16px");
        update({ icon: undefined, listStyleType: "none" });
        expect(startOf(root), "no markers").toBe("16px");
      },
      status: "holds",
    },
    {
      id: "List.layout.box",
      says: "a list has no margin, no padding but the marker's room, which counts inside its width, and takes the colour and font of its parent",
      about: "part root",
      fixture: unbuilt("Box", { c: salmon, ff: "monospace" }, [plain({ w: 200 })]),
      assert: ({ at }) => {
        const root = at({ of: "List", part: "root" });
        const sides = ["margin-top", "margin-bottom", "margin-left", "padding-top"] as const;
        expect(
          sides.map((side) => computed(root, side)),
          "margins and padding",
        ).toEqual(sides.map(() => "0px"));
        expect(computed(root, "padding-right"), "end").toBe("0px");
        expect(startOf(root), "marker's room").toBe("24px");
        expect(root.getBoundingClientRect().width, "width").toBe(200);
        expect(computed(root, "color"), "colour").toBe(salmon);
        expect(computed(root, "font-family"), "font").toBe(
          computed(root.parentElement as HTMLElement, "font-family"),
        );
      },
      status: "holds",
    },
    {
      id: "List.unstyled.browser-look",
      says: "unstyled leaves the list the browser's look, and keeps the variables, the data attributes and listStyleType",
      about: "part root",
      fixture: plain({
        unstyled: true,
        size: "xs",
        withPadding: true,
        listStyleType: "square",
      }),
      assert: ({ root }) => {
        expect(startOf(root), "padding").toBe("40px");
        expect(computed(root, "margin-top"), "margin").toBe("16px");
        expect(computed(root, "font-size"), "font size").toBe("16px");
        expect(computed(root, "--list-fz"), "--list-fz").toBe("0.75rem");
        expect(markerOf(root), "marker").toBe("square");
        expect(root.hasAttribute("data-with-padding"), "data-with-padding").toBe(true);
      },
      status: "holds",
    },
    {
      id: "List.style.over-own",
      says: "style wins over the list's own padding, margin, font size and line height on its root",
      about: "prop style",
      fixture: plain({
        size: "xl",
        style: {
          "padding-inline-start": "3px",
          margin: "5px",
          "font-size": "11px",
          "line-height": "13px",
        },
      }),
      assert: ({ root }) => {
        expect(startOf(root), "padding").toBe("3px");
        expect(computed(root, "margin-top"), "margin").toBe("5px");
        expect(type(root), "type").toEqual(["11px", "13px"]);
      },
      status: "holds",
    },
    {
      id: "List.mod.over-switches",
      says: "a mod writes over data-type and data-with-padding",
      about: "prop mod",
      fixture: plain({
        listStyleType: "square",
        withPadding: true,
        mod: { type: "mod", withPadding: "mod" },
      }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-type"), "data-type").toBe("mod");
        expect(root.getAttribute("data-with-padding"), "data-with-padding").toBe("mod");
      },
      status: "holds",
    },
    {
      id: "List.statics.item",
      says: "List carries ListItem as List.Item",
      about: "export List.Item",
      fixture: plain(),
      assert: ({ exports }) => {
        expect(Reflect.get(Object(exports.List), "Item"), "List.Item").toBe(exports.ListItem);
      },
      status: "holds",
    },
    ...itemEntries,
  ],
};
