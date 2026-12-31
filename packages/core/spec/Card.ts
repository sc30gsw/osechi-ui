import { expect } from "vite-plus/test";
import {
  computed,
  elementRoot,
  givesBackItsEntry,
  testColours,
  unbuilt,
  pixelsInRem,
} from "#/spec/fixtures.ts";
import {
  type Fixture,
  type FunctionEntry,
  type FunctionSpec,
  linkRoot,
  type Node,
  type Props,
  type Reference,
  type Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, rootPromises, seenFrom } from "#/spec/system-props.ts";

const reference = {
  props: [
    "shadow",
    "radius",
    "withBorder",
    "padding",
    "orientation",
    "component",
    "renderRoot",
    "mod",
    "style",
  ],
  parts: ["root", "section"],
  variables: ["--card-padding"],
  exports: ["Card.Section"],
} as const satisfies Reference;

const { salmon, olive } = testColours;

const content = "Content";
const padding = 20;
const holds = { about: "every part", status: "holds" } as const;
const section = { of: "CardSection", part: "root" } as const;

const text = (props: Props = {}): Node<"Box"> => unbuilt("Box", props, "Text");

const sectionOf = (props: Props = {}): Node<"CardSection"> =>
  unbuilt("CardSection", props, content);

const cardOf = (props: Props, children: Fixture["children"]): Node<"Card"> =>
  unbuilt("Card", { padding, w: 300, ...props }, children);

const alone = (props: Props = {}): Fixture => cardOf({}, [sectionOf(props)]);

const extendAndWithProps = "Card.section.statics-extend-with-props";

const shared = memberSuite({
  component: "CardSection",
  id: (area) => `Card.section.${area.replace(".", "-")}`,
  reference: { props: [], parts: ["root"], variables: [], exports: [] },
  fixture: alone,
  statuses: { ...layoutStatuses, "static classes": "holds" },
})
  .filter(({ id }) => id !== extendAndWithProps)
  .map((entry): MemberEntry => ({
    ...entry,
    assert: (rendered) => entry.assert(seenFrom(section.of, 1, rendered)),
  }));

const edges = ["top", "right", "bottom", "left"] as const;

type Edge = (typeof edges)[number];

const distances = (card: Element, inner: Element) => {
  const outside = card.getBoundingClientRect();
  const inside = inner.getBoundingClientRect();
  return {
    top: inside.top - outside.top,
    right: outside.right - inside.right,
    bottom: outside.bottom - inside.bottom,
    left: inside.left - outside.left,
  } satisfies Record<Edge, number>;
};

const flushOf = (card: Element, inner: Element) => {
  const from = distances(card, inner);
  return edges.filter((edge) => Math.abs(from[edge]) < 0.1);
};

const linesOf = (element: Element) =>
  edges.filter((edge) => computed(element, `border-${edge}-width`) === "1px");

const coveredSides = (each: Element) => {
  const { top, right, bottom, left } = each.getBoundingClientRect();
  const [middle, center] = [(top + bottom) / 2, (left + right) / 2];
  const justInside = {
    top: [center, top + 1],
    right: [right - 1, middle],
    bottom: [center, bottom - 1],
    left: [left + 1, middle],
  } satisfies Record<Edge, readonly [number, number]>;
  return edges.filter((edge) => {
    const [x, y] = justInside[edge];
    return document.elementFromPoint(x, y) !== each;
  });
};

const whileRingsTakePresses = (run: () => void) => {
  const sheet = document.createElement("style");
  sheet.textContent = "[data-card-section]::after { pointer-events: auto }";
  document.head.append(sheet);
  try {
    run();
  } finally {
    sheet.remove();
  }
};

const flushSections = ({ root, all }: Rendered) => all(section).map((each) => flushOf(root, each));

const lines = ({ all }: Rendered) => all(section).map(linesOf);

const threeApart = (props: Props = {}, orientation = "vertical") =>
  cardOf({ orientation }, [sectionOf(props), text(), sectionOf(props), text(), sectionOf(props)]);

const sectionEntries: readonly FunctionEntry[] = [
  ...shared,
  {
    ...holds,
    id: "Card.section.edges-vertical",
    says: "in a column a section reaches both sides of the card, the first child its top too, and the last its bottom",
    fixture: threeApart(),
    assert: (rendered) => {
      expect(flushSections(rendered), "edges reached").toEqual([
        ["top", "right", "left"],
        ["right", "left"],
        ["right", "bottom", "left"],
      ]);
    },
  },
  {
    ...holds,
    id: "Card.section.edges-horizontal",
    says: "in a row a section reaches the top and bottom of the card, the first child its left too, and the last its right",
    fixture: threeApart({ flex: "1 1 0" }, "horizontal"),
    assert: ({ root, all }) => {
      const sections = all(section).map((each) => distances(root, each));
      for (const [at, from] of sections.entries()) {
        expect([from.top, from.bottom], `top and bottom of section ${at}`).toEqual([0, 0]);
      }
      const [first, middle, last] = sections;
      expect(first?.left, "left of the first").toBe(0);
      expect(middle?.left, "left of the middle").toBeGreaterThan(padding);
      expect(middle?.right, "right of the middle").toBeGreaterThan(padding);
      expect(last?.left, "left of the last").toBeGreaterThan(padding);
      const lastMargin = computed(all(section).at(-1) as Element, "margin-right");
      expect(lastMargin, "margin of the last at the right").toBe(`-${padding}px`);
    },
  },
  {
    ...holds,
    id: "Card.section.edges-rtl",
    says: "in a row of a right-to-left page the first section reaches the right of the card and the last the left",
    fixture: {
      ...cardOf({ orientation: "horizontal", w: "max-content" }, [
        sectionOf(),
        text(),
        sectionOf(),
      ]),
      pageDir: "rtl",
    },
    assert: (rendered) => {
      expect(flushSections(rendered), "edges reached").toEqual([
        ["top", "right", "bottom"],
        ["top", "bottom", "left"],
      ]);
    },
  },
  {
    ...holds,
    id: "Card.section.edges-turned",
    says: "a section follows its card's orientation when it changes",
    fixture: cardOf({ w: "max-content" }, [sectionOf(), text()]),
    assert: ({ root, at, update }) => {
      expect(flushOf(root, at(section)), "in a column").toEqual(["top", "right", "left"]);
      update({ orientation: "horizontal" });
      expect(at(section).getAttribute("data-orientation"), "data-orientation").toBe("horizontal");
      expect(flushOf(root, at(section)), "in a row").toEqual(["top", "bottom", "left"]);
    },
  },
  {
    ...holds,
    id: "Card.section.edges-after-content",
    says: "a section that is not the first child keeps the padding above it",
    fixture: cardOf({}, [text(), sectionOf()]),
    assert: ({ root, at }) => {
      expect(flushOf(root, at(section)), "edges reached").toEqual(["right", "bottom", "left"]);
    },
  },
  {
    ...holds,
    id: "Card.section.edges-wrapped",
    says: "a section inside another element of the card reaches the card's sides alone, with no line of its own",
    fixture: cardOf({}, [unbuilt("Box", {}, [sectionOf({ withBorder: true })])]),
    assert: (rendered) => {
      expect(flushSections(rendered), "edges reached").toEqual([["right", "left"]]);
      expect(lines(rendered), "lines").toEqual([[]]);
    },
  },
  {
    ...holds,
    id: "Card.section.inherit-padding",
    says: "inheritPadding writes data-inherit-padding and gives the section the card's padding along the card's sides, and turning it off takes both back",
    fixture: alone({ inheritPadding: true }),
    assert: ({ at, update }) => {
      const root = at(section);
      const paddings = () => edges.map((edge) => computed(root, `padding-${edge}`));
      const own = `${padding}px`;
      expect(root.hasAttribute("data-inherit-padding"), "data-inherit-padding").toBe(true);
      expect(paddings(), "in a column").toEqual(["0px", own, "0px", own]);
      update({ orientation: "horizontal" });
      expect(paddings(), "in a row").toEqual([own, "0px", own, "0px"]);
      update({ inheritPadding: false }, 1);
      expect(root.hasAttribute("data-inherit-padding"), "attribute for false").toBe(false);
      expect(paddings(), "for false").toEqual(["0px", "0px", "0px", "0px"]);
    },
  },
  {
    ...holds,
    id: "Card.section.with-border",
    says: "withBorder writes data-with-border and draws a line on each side of the section that faces the card's content, none at the card's edge, and turning it off takes both back",
    fixture: threeApart({ withBorder: true }),
    assert: (rendered) => {
      const { at, update } = rendered;
      expect(at(section).hasAttribute("data-with-border"), "data-with-border").toBe(true);
      expect(lines(rendered), "in a column").toEqual([["bottom"], ["top", "bottom"], ["top"]]);
      update({ orientation: "horizontal" });
      expect(lines(rendered), "in a row").toEqual([["right"], ["right", "left"], ["left"]]);
      update({ withBorder: false }, 1);
      expect(at(section).hasAttribute("data-with-border"), "attribute for false").toBe(false);
      expect(linesOf(at(section)), "lines for false").toEqual([]);
    },
  },
  {
    ...holds,
    id: "Card.section.with-border-adjacent",
    says: "of two sections side by side only the first draws the line between them",
    fixture: cardOf({}, [
      sectionOf({ withBorder: true }),
      sectionOf({ withBorder: true }),
      sectionOf(),
      sectionOf({ withBorder: true }),
      text(),
    ]),
    assert: (rendered) => {
      expect(lines(rendered), "in a column").toEqual([["bottom"], ["bottom"], [], ["bottom"]]);
      rendered.update({ orientation: "horizontal" });
      expect(lines(rendered), "in a row").toEqual([["right"], ["right"], [], ["right"]]);
    },
  },
  {
    ...holds,
    id: "Card.section.box",
    says: "with no props a section is a block with no padding and no line, that counts its padding inside its width",
    fixture: alone({ w: 200, p: 12 }),
    assert: ({ at, update }) => {
      const root = at(section);
      expect(computed(root, "display"), "display").toBe("block");
      expect(linesOf(root), "lines").toEqual([]);
      expect(root.getBoundingClientRect().width, "width").toBe(200);
      update({ p: undefined }, 1);
      expect(computed(root, "padding-left"), "padding").toBe("0px");
    },
  },
  {
    ...holds,
    id: "Card.section.from-card",
    says: "classes, styles, vars and attributes given to the Card for section reach each section, under the section's own",
    fixture: unbuilt(
      "Card",
      {
        classes: { section: "from-the-card" },
        styles: { section: { color: olive, "outline-color": olive } },
        vars: () => ({ section: { "--spec-given": "3px" } }),
        attributes: { section: { "data-given": "card", title: "Hint" } },
      },
      [
        sectionOf(),
        sectionOf({
          classes: { root: "own" },
          styles: { root: { color: salmon } },
          attributes: { root: { "data-given": "own" } },
        }),
      ],
    ),
    assert: ({ all }) => {
      const read = all(section).map((each) => [
        each.classList.contains("from-the-card"),
        each.classList.contains("own"),
        computed(each, "color"),
        computed(each, "outline-color"),
        computed(each, "--spec-given"),
        each.getAttribute("data-given"),
        each.title,
      ]);
      expect(read, "what each section carries").toEqual([
        [true, false, olive, olive, "3px", "card", "Hint"],
        [true, true, salmon, olive, "3px", "own", "Hint"],
      ]);
    },
  },
  {
    ...holds,
    id: "Card.section.unstyled-from-card",
    says: "unstyled given to the Card drops the look of its sections too, and leaves one that takes focus the browser's own ring",
    fixture: cardOf({ unstyled: true }, [sectionOf({ withBorder: true, tabIndex: 0 })]),
    assert: ({ at }) => {
      expect(computed(at(section), "margin-left"), "margin").toBe("0px");
      expect(linesOf(at(section)), "lines").toEqual([]);
      expect(at(section).hasAttribute("data-with-border"), "data-with-border").toBe(true);
      at(section).focus({ focusVisible: true });
      expect(computed(at(section), "outline-style"), "ring").toBe("auto");
    },
  },
  {
    ...holds,
    id: extendAndWithProps,
    says: "CardSection.extend gives back the entry it is given, and CardSection.withProps gives a component whose unset props are the ones it fixes",
    fixture: alone(),
    assert: ({ exports }) => {
      givesBackItsEntry(exports, "CardSection");
      const { withProps } = Object(exports.CardSection);
      expect(typeof Reflect.apply(withProps, undefined, [{ withBorder: true }]), "withProps").toBe(
        "function",
      );
    },
  },
  {
    ...holds,
    id: "Card.section.children",
    says: "children render inside the section, which is a div with no component",
    fixture: alone(),
    assert: ({ at }) => {
      expect(at(section).localName, "component").toBe("div");
      expect(at(section).textContent, "children").toBe(content);
    },
  },
  {
    ...holds,
    id: "Card.section.component-element",
    says: 'component="a" renders the section as a link that keeps its href, the text colour around it and no underline',
    fixture: cardOf({ c: salmon }, [sectionOf({ component: "a", href: "#test-link" })]),
    assert: ({ at }) => {
      const link = at(section);
      expect(link.localName, "component").toBe("a");
      expect(link.getAttribute("href"), "href").toBe("#test-link");
      expect(computed(link, "color"), "color").toBe(salmon);
      expect(computed(link, "text-decoration-line"), "text-decoration-line").toBe("none");
    },
  },
  {
    ...holds,
    id: "Card.section.component-function",
    says: "component given a function renders what it returns, given the attributes and class of the section",
    fixture: cardOf({}, [
      unbuilt("CardSection", {
        component: elementRoot("article"),
        "data-given": "given",
        withBorder: true,
      }),
    ]),
    assert: ({ container, classOf }) => {
      const article = container.querySelector("article");
      expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
      expect(article?.hasAttribute("data-with-border"), "data-with-border").toBe(true);
      expect(article?.classList.contains(classOf(section)), "the part's class").toBe(true);
    },
  },
  {
    ...holds,
    id: "Card.section.component-button",
    says: "a section rendered as a button, disabled or not, takes the font of the card and draws no border of the browser's own",
    fixture: cardOf({ ff: "monospace", fz: 21 }, [
      sectionOf({ component: "button" }),
      sectionOf({ component: "button", disabled: true }),
    ]),
    assert: ({ root, all }) => {
      for (const button of all(section)) {
        expect(computed(button, "font-family"), "font-family").toBe(computed(root, "font-family"));
        expect(computed(button, "font-size"), "font-size").toBe("21px");
        expect(computed(button, "border-left-width"), "border").toBe("0px");
      }
    },
  },
  {
    ...holds,
    id: "Card.section.focus-ring",
    says: "a section that takes focus from the keyboard shows the focus ring inside its edges, where the card does not cut it off",
    fixture: cardOf({}, [sectionOf({ component: "a", href: "#test-link" })]),
    assert: ({ at }) => {
      const link = at(section);
      expect(computed(link, "outline-style"), "no focus").toBe("none");
      link.focus({ focusVisible: true });
      expect(computed(link, "outline-style"), "focus").toBe("solid");
      expect(computed(link, "outline-offset"), "offset").toBe("-2px");
    },
  },
  {
    about: "every part",
    id: "Card.section.focus-ring-on-top",
    says: "the focus ring of a section lies over the section's content, positioned, raised by a z-index or a Card, on every side, and lets a press through to the content",
    fixture: cardOf({ radius: 24 }, [
      ...[{ pos: "relative" }, { pos: "relative", style: { "z-index": "5" } }].map((props) =>
        unbuilt("CardSection", { component: "a", href: "#test-link" }, [
          unbuilt("Box", { ...props, bg: olive, h: 80 }),
        ]),
      ),
      unbuilt("CardSection", { tabIndex: 0 }, [unbuilt("Card", { h: 80 })]),
    ]),
    assert: ({ all }) => {
      for (const [at, each] of all(section).slice(0, 3).entries()) {
        each.focus({ focusVisible: true });
        expect(
          coveredSides(each),
          `sides of section ${at} a press lands on the content of`,
        ).toEqual(edges);
        whileRingsTakePresses(() => {
          expect(coveredSides(each), `sides of section ${at} the content covers`).toEqual([]);
        });
      }
    },
    status: {
      until: "Card 1",
      fails: "sides of section 0 the content covers: expected",
    },
  },
  {
    ...holds,
    id: "Card.section.overlapped",
    says: "what follows a section that takes focus and is pulled over it stays on top and takes the press there, focused or not",
    fixture: cardOf({}, [
      unbuilt("CardSection", { component: "a", href: "#test-link", h: 80 }, "Photo"),
      unbuilt("Box", { mt: -30, h: 60, bg: olive }, "Title"),
    ]),
    assert: ({ at }) => {
      const title = at({ of: "Box", part: "root" });
      const { top, left, width } = title.getBoundingClientRect();
      const onTheOverlap = () => document.elementFromPoint(left + width / 2, top + 15);
      expect(onTheOverlap(), "with no focus").toBe(title);
      at(section).focus({ focusVisible: true });
      expect(onTheOverlap(), "focused").toBe(title);
    },
  },
  {
    ...holds,
    id: "Card.section.focus-ring-scrolled",
    says: "a section that scrolls keeps its focus ring at its edges, with no line across its content",
    fixture: cardOf({}, [
      unbuilt("CardSection", { tabIndex: 0, h: 120, style: { overflow: "auto" } }, [
        unbuilt("Box", { bg: olive, h: 360 }),
      ]),
    ]),
    assert: ({ at }) => {
      const scrolling = at(section);
      const text = at({ of: "Box", part: "root" });
      scrolling.focus({ focusVisible: true });
      scrolling.scrollTop = 60;
      expect(scrolling.scrollTop, "scrolled").toBe(60);
      expect(computed(scrolling, "outline-style"), "ring at the edges").toBe("solid");
      const { top, left, width, height } = scrolling.getBoundingClientRect();
      whileRingsTakePresses(() => {
        const onTop = Array.from({ length: height - 1 }, (_, down) =>
          document.elementFromPoint(left + width / 2, top + down + 0.5),
        );
        expect([...new Set(onTop)], "on top of every line").toEqual([text]);
      });
    },
  },
  {
    ...holds,
    id: "Card.section.style-over-own",
    says: "style wins over the section's own margins, lines and padding",
    fixture: alone({
      withBorder: true,
      inheritPadding: true,
      style: { "margin-left": "3px", "padding-left": "5px", "border-top": "2px dashed" },
    }),
    assert: ({ at }) => {
      expect(computed(at(section), "margin-left"), "margin").toBe("3px");
      expect(computed(at(section), "padding-left"), "padding").toBe("5px");
      expect(computed(at(section), "border-top-width"), "line").toBe("2px");
    },
  },
  {
    ...holds,
    id: "Card.section.mod-over-switches",
    says: "a mod given to a section writes over data-orientation, data-with-border and data-inherit-padding",
    fixture: alone({
      withBorder: true,
      inheritPadding: true,
      mod: { orientation: "mod", withBorder: "mod", inheritPadding: "mod" },
    }),
    assert: ({ at }) => {
      for (const name of ["data-orientation", "data-with-border", "data-inherit-padding"]) {
        expect(at(section).getAttribute(name), name).toBe("mod");
      }
    },
  },
];

const card = (props: Props = {}) => unbuilt("Card", props, [sectionOf()]);

const paddingOf = (element: Element) => computed(element, "padding-left");

const borderOf = (root: HTMLElement) =>
  `${computed(root, "border-top-width")} ${computed(root, "border-top-style")}`;

const themed = (fixture: Fixture, components: Props): Fixture => ({
  ...fixture,
  provider: { unbuilt: { theme: { components } } },
});

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

export const cardSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Card",
      reference,
      fixture: card,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Card", card),
    {
      id: "Card.layout.surface",
      says: "with no props the root is a rounded column that cuts off what reaches over its corners, with the md padding, a shadow and no border",
      about: "every part",
      fixture: card(),
      assert: ({ root }) => {
        expect(computed(root, "display"), "display").toBe("flex");
        expect(computed(root, "flex-direction"), "direction").toBe("column");
        expect(computed(root, "overflow-x"), "overflow").toBe("hidden");
        expect(computed(root, "position"), "position").toBe("relative");
        expect(paddingOf(root), "padding").toBe("16px");
        expect(computed(root, "box-shadow"), "shadow").not.toBe("none");
        expect(borderOf(root), "border").toBe("0px none");
        expect(
          Number.parseFloat(computed(root, "border-top-left-radius")),
          "radius",
        ).toBeGreaterThan(0);
      },
      status: "holds",
    },
    {
      id: "Card.surface.shadow",
      says: "shadow, a key of the scale or a CSS shadow, draws the card as it draws a Paper",
      about: "prop shadow",
      fixture: card({ shadow: "md" }),
      assert: ({ root, update }) => {
        expect(computed(root, "box-shadow"), "a key").not.toBe("none");
        update({ shadow: `0 0 4px 0 ${salmon}` });
        expect(computed(root, "box-shadow"), "a CSS shadow").toBe(`${salmon} 0px 0px 4px 0px`);
      },
      status: "holds",
    },
    {
      id: "Card.surface.radius",
      says: "radius, a key of the scale or a number of pixels, rounds the card as it rounds a Paper",
      about: "prop radius",
      fixture: card({ radius: "xs" }),
      assert: ({ root, update }) => {
        expect(computed(root, "border-top-left-radius"), "a key").toBe("2px");
        update({ radius: 12 });
        expect(computed(root, "border-top-left-radius"), "a number").toBe("12px");
      },
      status: "holds",
    },
    {
      id: "Card.surface.with-border",
      says: "withBorder draws the border a Paper draws and writes data-with-border, and turning it off takes both back",
      about: "prop withBorder",
      fixture: card({ withBorder: true }),
      assert: ({ root, update }) => {
        expect(borderOf(root), "border").toBe("1px solid");
        expect(root.hasAttribute("data-with-border"), "data-with-border").toBe(true);
        update({ withBorder: false });
        expect(borderOf(root), "border for false").toBe("0px none");
        expect(root.hasAttribute("data-with-border"), "data-with-border for false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Card.surface.paper-theme",
      says: "a theme's Paper defaults reach the card, and its Card defaults win over them",
      about: "prop withBorder",
      fixture: themed(card(), {
        Paper: { defaultProps: { withBorder: true, radius: 3 } },
        Card: { defaultProps: { radius: 5 } },
      }),
      assert: ({ root }) => {
        expect(borderOf(root), "Paper's withBorder").toBe("1px solid");
        expect(computed(root, "border-top-left-radius"), "Card's radius").toBe("5px");
      },
      status: "holds",
    },
    {
      id: "Card.padding.scale",
      says: "padding takes each key of the spacing scale, xs to xl, each wider than the one before",
      about: "prop padding",
      fixture: card(),
      assert: ({ root, update }) => {
        const paddings = steps.map((padding) => {
          update({ padding });
          return Number.parseFloat(paddingOf(root));
        });
        expect(paddings[0], "xs").toBeGreaterThan(0);
        expect(new Set(paddings).size, "distinct paddings").toBe(paddings.length);
        expect(
          paddings.toSorted((one, other) => one - other),
          "paddings in the order of the scale",
        ).toEqual(paddings);
      },
      status: "holds",
    },
    {
      id: "Card.padding.value",
      says: "padding takes a number as pixels, 0 included, and a length, and a section reaches the card's edge under each",
      about: "variable --card-padding",
      fixture: card(),
      assert: ({ root, at, update }) => {
        for (const [padding, expected] of [
          [12, "12px"],
          [0, "0px"],
          ["2rem", "32px"],
          ["calc(1rem + 2px)", "18px"],
        ] as const) {
          update({ padding });
          expect(paddingOf(root), `padding ${padding}`).toBe(expected);
          const left = at({ part: "section" }).getBoundingClientRect().left;
          expect(left, `left of the section at ${padding}`).toBe(root.getBoundingClientRect().left);
        }
      },
      status: "holds",
    },
    {
      id: "Card.padding.nested",
      says: "a Card inside a section of another starts from its own padding and orientation",
      about: "prop padding",
      fixture: cardOf({ padding: 40, orientation: "horizontal" }, [
        unbuilt("CardSection", {}, [card()]),
      ]),
      assert: ({ all }) => {
        const inner = all({ part: "root" }).at(1) as HTMLElement;
        const innerSection = all({ part: "section" }).at(1) as HTMLElement;
        expect(paddingOf(inner), "padding").toBe("16px");
        expect(computed(innerSection, "margin-left"), "the section's reach").toBe("-16px");
        expect(innerSection.getAttribute("data-orientation"), "orientation").toBe("vertical");
      },
      status: "holds",
    },
    {
      id: "Card.orientation.direction",
      says: "orientation writes data-orientation on the root and on each section and lays the children out in a row or in a column",
      about: "prop orientation",
      fixture: cardOf({ orientation: "horizontal" }, [sectionOf(), text(), sectionOf()]),
      assert: ({ root, all, update }) => {
        const written = () =>
          [root, ...all({ part: "section" })].map((each) => each.getAttribute("data-orientation"));
        expect(computed(root, "flex-direction"), "horizontal").toBe("row");
        expect(written(), "data-orientation").toEqual(["horizontal", "horizontal", "horizontal"]);
        update({ orientation: undefined });
        expect(computed(root, "flex-direction"), "not given").toBe("column");
        expect(written(), "data-orientation not given").toEqual([
          "vertical",
          "vertical",
          "vertical",
        ]);
      },
      status: "holds",
    },
    {
      id: "Card.layout.unstyled",
      says: "unstyled drops the look of the card and of the Paper it is, and keeps the variable and the data attributes",
      about: "every part",
      fixture: card({ unstyled: true, withBorder: true, padding: 12, shadow: "md" }),
      assert: ({ root }) => {
        expect(computed(root, "display"), "display").toBe("block");
        expect(paddingOf(root), "padding").toBe("0px");
        expect(computed(root, "background-color"), "background").toBe("rgba(0, 0, 0, 0)");
        expect(borderOf(root), "border").toBe("0px none");
        expect(computed(root, "--card-padding"), "--card-padding").toBe(pixelsInRem(12));
        expect(root.getAttribute("data-orientation"), "data-orientation").toBe("vertical");
        expect(root.hasAttribute("data-with-border"), "data-with-border").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Card.root.children",
      says: "children render inside the root in order, a section among them",
      about: "part section",
      fixture: cardOf({}, [text(), sectionOf()]),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe("TextContent");
      },
      status: "holds",
    },
    {
      id: "Card.component.default",
      says: "with no component the root is a div",
      about: "prop component",
      fixture: card(),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("div");
      },
      status: "holds",
    },
    {
      id: "Card.component.element",
      says: 'component="a" renders the root as a link that keeps its href, lays out as a card and shows the focus ring',
      about: "prop component",
      fixture: unbuilt("Card", { component: "a", href: "#test-link" }, [sectionOf()]),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "href").toBe("#test-link");
        expect(computed(root, "display"), "display").toBe("flex");
        expect(computed(root, "text-decoration-line"), "text-decoration-line").toBe("none");
        root.focus({ focusVisible: true });
        expect(computed(root, "outline-style"), "focus").toBe("solid");
      },
      status: "holds",
    },
    {
      id: "Card.component.function",
      says: "component given a function renders what it returns, given the attributes and class Card puts on its root",
      about: "prop component",
      fixture: unbuilt("Card", {
        component: elementRoot("article"),
        "data-given": "given",
        withBorder: true,
      }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.getAttribute("data-orientation"), "data-orientation").toBe("vertical");
        expect(article?.hasAttribute("data-with-border"), "data-with-border").toBe(true);
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "Card.render-root.carries",
      says: "the root renderRoot returns carries the attributes, the padding and the sections of the card",
      about: "prop renderRoot",
      fixture: card({ renderRoot: linkRoot, padding: 12, "data-given": "given" }),
      assert: ({ root, at }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.getAttribute("data-orientation"), "data-orientation").toBe("vertical");
        expect(paddingOf(root), "padding").toBe("12px");
        expect(root.contains(at({ part: "section" })), "the section inside").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Card.style.over-own",
      says: "style wins over the root's own padding, layout and background",
      about: "prop style",
      fixture: card({
        padding: 12,
        style: { padding: "3px", display: "grid", "background-color": olive },
      }),
      assert: ({ root }) => {
        expect(paddingOf(root), "padding").toBe("3px");
        expect(computed(root, "display"), "display").toBe("grid");
        expect(computed(root, "background-color"), "background").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Card.mod.over-orientation",
      says: "mod given a value for orientation writes it over the data-orientation Card writes, and leaves the sections their own",
      about: "prop mod",
      fixture: card({ mod: { orientation: "from-the-mod" } }),
      assert: ({ root, at }) => {
        expect(root.getAttribute("data-orientation"), "root").toBe("from-the-mod");
        expect(at({ part: "section" }).getAttribute("data-orientation"), "section").toBe(
          "vertical",
        );
      },
      status: "holds",
    },
    {
      id: "Card.statics.section",
      says: "Card carries CardSection as Card.Section",
      about: "export Card.Section",
      fixture: card(),
      assert: ({ exports }) => {
        expect(Reflect.get(Object(exports.Card), "Section"), "Card.Section").toBe(
          exports.CardSection,
        );
      },
      status: "holds",
    },
    ...sectionEntries.map((entry) => ({ ...entry, about: "part section" as const })),
  ],
};
