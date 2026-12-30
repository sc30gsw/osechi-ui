import { expect, vi } from "vite-plus/test";
import { computed, paletteNames, testColours, unbuilt } from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  type Props,
  type PropsOf,
  type Reference,
  stillLoading,
} from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "color",
    "size",
    "autoContrast",
    "scrollSpyOptions",
    "initialData",
    "getControlProps",
    "minDepthToOffset",
    "depthOffset",
    "radius",
    "variant",
    "withGuideline",
    "reinitializeRef",
  ],
  parts: ["root", "control"],
  variables: [
    "--toc-bg",
    "--toc-color",
    "--toc-rail-color",
    "--toc-size",
    "--toc-padding-y",
    "--toc-padding-x",
    "--toc-depth-offset",
    "--toc-radius",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type TableOfContentsEntry = FunctionEntry<typeof reference>;

type Payload = Parameters<NonNullable<PropsOf<"TableOfContents">["getControlProps"]>>[0];

const thePage = {
  selector: "html, body",
  offset: 9999,
  getDepth: (element: HTMLElement) => (element.localName === "html" ? 2 : 3),
  getValue: (element: HTMLElement) => (element.localName === "html" ? "Guide" : "Install"),
};

const contents = (props: Props = {}) =>
  unbuilt("TableOfContents", { scrollSpyOptions: thePage, ...props });

const unread = (props: Props = {}) =>
  unbuilt("TableOfContents", { scrollSpyOptions: stillLoading, ...props });

const control = { part: "control" } as const;
const inTheBox = { selector: "#parts :is(h1, h2, h3, div)" };

type Placed = {
  readonly tag: string;
  readonly text: string;
  readonly top: number;
  readonly id?: string;
};

const guide = [
  { tag: "h1", text: "Guide", top: 0, id: "guide" },
  { tag: "h2", text: "Install", top: 300, id: "install" },
  { tag: "h3", text: "From npm", top: 600, id: "npm" },
] as const satisfies readonly Placed[];

function placed(container: HTMLElement, parts: readonly Placed[]): HTMLElement[] {
  const box = document.createElement("div");
  box.id = "parts";
  container.querySelector("#parts")?.remove();
  container.append(box);
  return parts.map(({ tag, text, top, id }) => {
    const heading = document.createElement(tag);
    heading.textContent = text;
    if (id !== undefined) heading.id = id;
    Object.assign(heading.style, { position: "fixed", top: `${top}px`, margin: "0" });
    box.append(heading);
    return heading;
  });
}

const textsOf = (controls: readonly HTMLElement[]) => controls.map((each) => each.textContent);

const activeOf = (controls: readonly HTMLElement[]) =>
  controls
    .filter((each) => each.getAttribute("aria-current") === "location")
    .map((each) => each.textContent);

const offsets = (controls: readonly HTMLElement[]) =>
  controls.map((each) => computed(each, "padding-left"));

const line = (root: HTMLElement) => computed(root, "background-image");
const bar = (element: HTMLElement) => getComputedStyle(element, "::before");

const systemColor = (name: string) => {
  const probe = document.createElement("i");
  probe.style.color = name;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
};

const calm = { styles: { control: still.style } };

const shared = sharedSuite({
  component: "TableOfContents",
  reference,
  fixture: contents,
  statuses: {
    parts: "holds",
    mod: "holds",
    "mod over the component's data attributes": "holds",
    variant: "Button 3",
    size: "holds",
    vars: "holds",
    attributes: "holds",
    "classes as a function": "holds",
    "styles as a function": "holds",
    "style as a list": "holds",
    "style as a function": "holds",
    "static classes": "holds",
    "static varsResolver": "foundations 20",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  },
});

const headingEntries: TableOfContentsEntry[] = [
  {
    id: "TableOfContents.headings.read",
    says: "renders a button for each heading of the page, in its order, with the heading's text, and none for other elements",
    about: "part control",
    fixture: unread(),
    assert: ({ container, all, update }) => {
      placed(container, [...guide, { tag: "p", text: "Text", top: 0 }]);
      update({ scrollSpyOptions: undefined });
      const controls = all(control);
      expect(textsOf(controls), "the controls").toEqual(["Guide", "Install", "From npm"]);
      for (const each of controls) {
        expect([each.localName, each.getAttribute("type")], "a control").toEqual([
          "button",
          "button",
        ]);
      }
    },
    status: "holds",
  },
  {
    id: "TableOfContents.headings.options",
    says: "scrollSpyOptions says which elements are headings, their depth and their text, and a new selector reads the page again",
    about: "prop scrollSpyOptions",
    fixture: unread(),
    assert: ({ container, all, update }) => {
      placed(container, [...guide, { tag: "div", text: "Other", top: 900, id: "other" }]);
      update({
        scrollSpyOptions: {
          selector: "#parts div, #parts h1",
          getDepth: () => 4,
          getValue: (element: HTMLElement) => `${element.id}!`,
        },
      });
      expect(textsOf(all(control)), "the controls").toEqual(["guide!", "other!"]);
      expect(offsets(all(control)), "the offsets").toEqual(["36px", "36px"]);
      update({ scrollSpyOptions: { selector: "#parts h2" } });
      expect(textsOf(all(control)), "a new selector").toEqual(["Install"]);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.headings.scroll-host",
    says: "follows the scrolls of scrollSpyOptions.scrollHost and measures from its offset",
    about: "prop scrollSpyOptions",
    fixture: unread(),
    assert: ({ container, all, update }) => {
      const parts = placed(container, guide);
      const box = container.querySelector<HTMLElement>("#parts");
      update({ scrollSpyOptions: { ...inTheBox, scrollHost: box, offset: 290 } });
      expect(activeOf(all(control)), "the nearest to the offset").toEqual(["Install"]);
      parts[2].style.top = "280px";
      parts[1].style.top = "0";
      window.dispatchEvent(new Event("scroll"));
      update({});
      expect(activeOf(all(control)), "after a scroll of the window").toEqual(["Install"]);
      box?.dispatchEvent(new Event("scroll"));
      update({});
      expect(activeOf(all(control)), "after a scroll of the host").toEqual(["From npm"]);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.initial-data.until-read",
    says: "shows initialData, with no active control, until the headings are read, and nothing without it",
    about: "prop initialData",
    fixture: unread(),
    assert: ({ container, root, all, update }) => {
      expect(root.childElementCount, "without initialData").toBe(0);
      update({
        initialData: [
          { depth: 1, value: "First guess" },
          { depth: 3, value: "Second guess", id: "install" },
        ],
      });
      expect(textsOf(all(control)), "initialData").toEqual(["First guess", "Second guess"]);
      expect(offsets(all(control)), "the offsets").toEqual(["12px", "24px"]);
      expect(activeOf(all(control)), "the active control").toEqual([]);
      all(control)[0].click();
      placed(container, guide);
      update({ scrollSpyOptions: inTheBox });
      expect(textsOf(all(control)), "the page").toEqual(["Guide", "Install", "From npm"]);
      expect(activeOf(all(control)), "the active control").toEqual(["Guide"]);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.initial-data.kept",
    says: "keeps the element and the focus of an initialData control once the headings are read: by its id, or by its place without one",
    about: "prop initialData",
    fixture: unread({
      initialData: [
        { depth: 1, value: "First guess" },
        { depth: 2, value: "Second guess", id: "npm" },
      ],
    }),
    assert: ({ container, all, update }) => {
      const [first, second] = all(control);
      second.focus();
      placed(container, guide);
      update({ scrollSpyOptions: inTheBox });
      const controls = all(control);
      expect(controls[0], "by its place").toBe(first);
      expect(controls[2], "by its id").toBe(second);
      expect(textsOf(controls), "the texts").toEqual(["Guide", "Install", "From npm"]);
      expect(document.activeElement, "the focus").toBe(second);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.initial-data.read-again",
    says: "once the first reading joined an initialData control without an id to the heading at its place, a later reading keeps the control and the focus for that heading, not for the place",
    about: "prop initialData",
    fixture: unread(),
    assert: ({ container, beside }) => {
      let reinitialize = (): void => undefined;
      placed(container, guide.slice(0, 2));
      const shown = beside(
        contents({
          "data-testid": "joined",
          scrollSpyOptions: stillLoading,
          initialData: [
            { depth: 1, value: "First guess" },
            { depth: 2, value: "Second guess" },
          ],
          reinitializeRef: (given: () => void) => {
            reinitialize = given;
          },
        }),
      );
      const own = () => [...container.querySelectorAll<HTMLElement>('[data-testid="joined"] > *')];
      const [first, second] = own();
      second.focus();
      shown.update({ scrollSpyOptions: inTheBox });
      expect(own(), "the first reading").toEqual([first, second]);
      expect(document.activeElement, "the focus").toBe(second);
      placed(container, [{ tag: "h1", text: "Preface", top: 0, id: "preface" }, ...guide]);
      reinitialize();
      shown.update({});
      expect(textsOf(own()), "the texts").toEqual(["Preface", "Guide", "Install", "From npm"]);
      expect(own()[1], "the control of Guide").toBe(first);
      expect(own()[2], "the control of Install").toBe(second);
      expect(document.activeElement, "the focus after").toBe(second);
      placed(container, [guide[0]]);
      reinitialize();
      shown.update({});
      expect(document.activeElement, "the focus once its heading is gone").toBe(document.body);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.initial-data.no-headings",
    says: "shows nothing once the page is read and has no heading, initialData or not",
    about: "prop initialData",
    fixture: contents({
      scrollSpyOptions: { selector: "#no-such-heading" },
      initialData: [{ depth: 1, value: "Guess", id: "guess" }],
    }),
    assert: ({ root }) => {
      expect(root.childElementCount, "the controls").toBe(0);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.headings.reinitialize",
    says: "reinitializeRef is given a function that reads the page again: new headings get a control, removed ones lose theirs, and one that stays keeps its element, and its focus where it keeps its place",
    about: "prop reinitializeRef",
    fixture: unread(),
    assert: ({ container, beside }) => {
      let reinitialize = (): void => undefined;
      placed(container, guide);
      const shown = beside(
        contents({
          "data-testid": "read-again",
          scrollSpyOptions: inTheBox,
          reinitializeRef: (given: () => void) => {
            reinitialize = given;
          },
        }),
      );
      const own = () => [
        ...container.querySelectorAll<HTMLElement>('[data-testid="read-again"] > *'),
      ];
      const stays = own()[1];
      stays.focus();
      placed(container, [
        guide[0],
        { ...guide[1], text: "Install it" },
        { tag: "h2", text: "Use", top: 600, id: "use" },
      ]);
      expect(textsOf(own()), "before").toEqual(["Guide", "Install", "From npm"]);
      reinitialize();
      shown.update({});
      expect(textsOf(own()), "after").toEqual(["Guide", "Install it", "Use"]);
      expect(own()[1], "the control that stays").toBe(stays);
      expect(document.activeElement, "the focus").toBe(stays);
      placed(container, [
        { tag: "h1", text: "Preface", top: 0, id: "preface" },
        { ...guide[1], top: 300 },
      ]);
      reinitialize();
      shown.update({});
      expect(textsOf(own()), "a new first one").toEqual(["Preface", "Install"]);
      expect(own()[1], "the control in another place").toBe(stays);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.headings.without-ids",
    says: "keeps the control and the focus of a heading without an id when another heading comes before it",
    about: "part control",
    fixture: unread(),
    assert: ({ container, beside }) => {
      let reinitialize = (): void => undefined;
      const [first] = placed(
        container,
        guide.slice(0, 2).map(({ tag, text, top }) => ({ tag, text, top })),
      );
      const shown = beside(
        contents({
          "data-testid": "without-ids",
          scrollSpyOptions: inTheBox,
          reinitializeRef: (given: () => void) => {
            reinitialize = given;
          },
        }),
      );
      const own = () => [
        ...container.querySelectorAll<HTMLElement>('[data-testid="without-ids"] > *'),
      ];
      const [, install] = own();
      install.focus();
      const preface = document.createElement("h2");
      preface.textContent = "Preface";
      first.before(preface);
      reinitialize();
      shown.update({});
      expect(textsOf(own()), "the texts").toEqual(["Preface", "Guide", "Install"]);
      expect(own()[2], "the control of Install").toBe(install);
      expect(document.activeElement, "the focus").toBe(install);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.headings.alike",
    says: "gives each of two headings with the same id a control",
    about: "part control",
    fixture: unread(),
    assert: ({ container, all, update }) => {
      placed(container, [guide[0], { ...guide[1], id: "guide" }]);
      update({ scrollSpyOptions: inTheBox });
      expect(textsOf(all(control)), "the controls").toEqual(["Guide", "Install"]);
      expect(activeOf(all(control)), "the active control").toEqual(["Guide"]);
    },
    status: "holds",
  },
];

const activeEntries: TableOfContentsEntry[] = [
  {
    id: "TableOfContents.active.follows",
    says: 'the control of the heading nearest to the top, and no other, has data-active and aria-current="location", at first and after a scroll',
    about: "part control",
    fixture: unread(),
    assert: ({ container, all, update }) => {
      const parts = placed(container, guide);
      update({ scrollSpyOptions: inTheBox });
      const [first, second] = all(control);
      expect(first.hasAttribute("data-active"), "data-active").toBe(true);
      expect(second.hasAttribute("data-active"), "data-active of another").toBe(false);
      expect(second.hasAttribute("aria-current"), "aria-current of another").toBe(false);
      expect(activeOf(all(control)), "at first").toEqual(["Guide"]);
      for (const [index, part] of parts.entries()) part.style.top = `${index * 300 - 290}px`;
      window.dispatchEvent(new Event("scroll"));
      update({});
      expect(activeOf(all(control)), "after a scroll").toEqual(["Install"]);
      expect(first.hasAttribute("data-active"), "data-active after a scroll").toBe(false);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.active.scrolls",
    says: "a click on a control scrolls its heading into view once, and the element that took its place once it is replaced",
    about: "part control",
    fixture: unread(),
    assert: ({ container, all, update }) => {
      const scrolled: unknown[] = [];
      const heard = (headings: readonly HTMLElement[]) => {
        for (const heading of headings) {
          heading.scrollIntoView = (...given: unknown[]) => {
            scrolled.push(heading, given.length);
          };
        }
        return headings;
      };
      const [, install] = heard(placed(container, guide));
      update({ scrollSpyOptions: inTheBox });
      all(control)[1].click();
      expect(scrolled, "the heading").toEqual([install, 0]);
      const [, again] = heard(placed(container, guide));
      all(control)[1].click();
      expect(scrolled.slice(2), "the new one").toEqual([again, 0]);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.control-props.given",
    says: "getControlProps gives the props of each control from active and data, in place of the text and the click, and its class and style join those of the part",
    about: "prop getControlProps",
    fixture: unread({ classes: { control: "own-part" } }),
    assert: ({ container, all, update, classOf }) => {
      const onClick = vi.fn();
      const [heading] = placed(container, guide);
      const scrollIntoView = vi.fn();
      heading.scrollIntoView = scrollIntoView;
      update({
        scrollSpyOptions: inTheBox,
        getControlProps: ({ active, data }: Payload) => ({
          children: `${data.value}, ${data.depth}, ${active ? "active" : "not active"}`,
          "data-given": data.id,
          class: "own-control",
          style: { "letter-spacing": "3px" },
          onClick: () => onClick(data.getNode()),
        }),
      });
      const [first, second] = all(control);
      expect(textsOf([first, second]), "the children").toEqual([
        "Guide, 1, active",
        "Install, 2, not active",
      ]);
      expect(second.getAttribute("data-given"), "a data attribute").toBe("install");
      expect(first.className.split(" "), "the classes").toEqual(
        expect.arrayContaining([classOf(control), "own-part", "own-control"]),
      );
      expect(computed(first, "letter-spacing"), "the style").toBe("3px");
      expect(offsets([first]), "the style of the part").toEqual(["12px"]);
      first.click();
      expect(onClick.mock.calls, "its onClick").toEqual([[heading]]);
      expect(scrollIntoView, "the library's own click").not.toHaveBeenCalled();
    },
    status: "holds",
  },
  {
    id: "TableOfContents.control-props.link",
    says: "getControlProps can make a control a link and write an aria-current of its own",
    about: "prop getControlProps",
    fixture: unread(),
    assert: ({ container, all, update }) => {
      placed(container, guide);
      update({
        scrollSpyOptions: inTheBox,
        getControlProps: ({ data }: Payload) => ({
          component: "a",
          href: `#${data.id}`,
          "aria-current": "step",
          children: data.value,
        }),
      });
      const [link] = all(control);
      expect([link.localName, link.getAttribute("href")], "a link").toEqual(["a", "#guide"]);
      expect(link.hasAttribute("type"), "type").toBe(false);
      expect(link.getAttribute("aria-current"), "aria-current").toBe("step");
    },
    status: "holds",
  },
  {
    id: "TableOfContents.control-props.some",
    says: "a heading for which getControlProps returns nothing keeps its text and the click that scrolls to it",
    about: "prop getControlProps",
    fixture: unread(),
    assert: ({ container, all, update }) => {
      const heading = placed(container, guide)[1];
      const scrollIntoView = vi.fn();
      heading.scrollIntoView = scrollIntoView;
      update({
        scrollSpyOptions: inTheBox,
        getControlProps: ({ data }: Payload) =>
          data.id === "guide" ? { children: "Start" } : undefined,
      });
      const [first, second] = all(control);
      expect(textsOf([first, second]), "the texts").toEqual(["Start", "Install"]);
      second.click();
      expect(scrollIntoView, "the click").toHaveBeenCalledOnce();
    },
    status: "holds",
  },
  {
    id: "TableOfContents.control-props.calls",
    says: "getControlProps runs once for each control, again for the two whose active changed when it reads active, and for none when it does not",
    about: "prop getControlProps",
    fixture: unread(),
    assert: ({ container, update }) => {
      const parts = placed(container, guide);
      const readsActive = vi.fn(({ active, data }: Payload) => ({
        children: active ? data.value : "",
      }));
      const scrollTo = (top: number) => {
        for (const [index, part] of parts.entries()) part.style.top = `${index * 300 - top}px`;
        window.dispatchEvent(new Event("scroll"));
        update({});
      };
      update({ scrollSpyOptions: inTheBox, getControlProps: readsActive });
      expect(readsActive, "at first").toHaveBeenCalledTimes(3);
      scrollTo(300);
      expect(readsActive, "after a scroll").toHaveBeenCalledTimes(5);
      const readsNone = vi.fn(({ data }: Payload) => ({
        children: data.value,
      }));
      update({ getControlProps: readsNone });
      scrollTo(0);
      expect(readsNone, "without active").toHaveBeenCalledTimes(3);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.control-props.before-reading",
    says: "until the headings are read getControlProps is given initialData, with active false and a getNode that gives undefined",
    about: "prop getControlProps",
    fixture: unread({
      initialData: [{ depth: 2, value: "Guess" }],
      getControlProps: ({ active, data }: Payload) => ({
        children: JSON.stringify([active, data.depth, data.value, data.id, typeof data.getNode()]),
      }),
    }),
    assert: ({ all }) => {
      expect(textsOf(all(control)), "what it was given").toEqual([
        '[false,2,"Guess",null,"undefined"]',
      ]);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.theme.active-class",
    says: "a theme's activeClassName is on each control in place of the movement of a press, and on no disabled one, and an empty one leaves the movement out",
    about: "part control",
    fixture: unbuilt("OsechiProvider", { theme: { activeClassName: "own-active" } }, [
      unbuilt("Box", {}, [
        unbuilt("TableOfContents", {
          scrollSpyOptions: {
            selector: "html, body",
            getValue: (element: Element) => element.localName,
          },
          getControlProps: ({ data }: { data: { value: string } }) => ({
            children: data.value,
            disabled: data.value === "html",
          }),
        }),
        ...[
          { getControlProps: () => ({ children: "html", "data-disabled": true }) },
          { getControlProps: () => ({ children: "html", disabled: "" as const }) },
          { attributes: { control: { "data-disabled": "" } } },
          { attributes: { control: { disabled: true } } },
        ].map((disabled) =>
          unbuilt("TableOfContents", {
            scrollSpyOptions: { selector: "html", getValue: () => "html" },
            ...disabled,
          }),
        ),
      ]),
    ]),
    assert: ({ container, update }) => {
      const held = () =>
        [...container.querySelectorAll(".own-active")].map((element) => element.textContent);
      expect(held()).toEqual(["body"]);
      const pressed = container.querySelector(".own-active") ?? container;
      update({ theme: { activeClassName: "" } });
      expect(held(), "an empty class").toEqual([]);
      const still = pressed.classList.length;
      update({ theme: {} });
      expect(pressed.classList.length, "the movement adds a class").toBeGreaterThan(still);
    },
    status: "holds",
  },
];

const offsetEntries: TableOfContentsEntry[] = [
  {
    id: "TableOfContents.offset.depth",
    says: "the first two levels start at the padding, each further one a depthOffset further in, and minDepthToOffset moves the first level that does",
    about: "prop minDepthToOffset",
    fixture: unread({
      initialData: [1, 2, 3, 4].map((depth) => ({ depth, value: `Level ${depth}` })),
    }),
    assert: ({ all, update }) => {
      const read = () => offsets(all(control));
      expect(read(), "unset").toEqual(["12px", "12px", "24px", "36px"]);
      update({ minDepthToOffset: 0 });
      expect(read(), "0").toEqual(["12px", "24px", "36px", "48px"]);
      update({ minDepthToOffset: 2 });
      expect(read(), "2").toEqual(["12px", "12px", "12px", "24px"]);
      update({ minDepthToOffset: 1, depthOffset: 40 });
      expect(read(), "depthOffset 40").toEqual(["12px", "12px", "52px", "92px"]);
      update({ depthOffset: "1rem", size: "xl" });
      expect(read(), "depthOffset 1rem at xl").toEqual(["18px", "18px", "34px", "50px"]);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.offset.no-depth",
    says: "a heading whose depth is not a number starts at the padding",
    about: "prop scrollSpyOptions",
    fixture: contents({ scrollSpyOptions: { ...thePage, getDepth: undefined } }),
    assert: ({ all }) => {
      expect(offsets(all(control)), "the offsets").toEqual(["12px", "12px"]);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.offset.direction",
    says: "in right-to-left text the offset, the guideline and the bar are on the right",
    about: "prop depthOffset",
    fixture: contents({ dir: "rtl", depthOffset: 40 }),
    assert: ({ root, all }) => {
      const [, second] = all(control);
      expect(computed(second, "padding-right"), "the offset").toBe("52px");
      expect(line(root), "the line").toMatch(/^linear-gradient\(to left, .+ 1px, /);
      expect(bar(second).right, "the bar").toBe("0px");
    },
    status: "holds",
  },
  {
    id: "TableOfContents.size.scale",
    says: "a named size sets the text, the padding and the offset, sm unless given, and a number or a length the text only",
    about: "prop size",
    fixture: contents(),
    assert: ({ all, update }) => {
      const read = () => {
        const [, second] = all(control);
        return ["font-size", "padding-top", "padding-right", "padding-left"].map((property) =>
          computed(second, property),
        );
      };
      const unset = read();
      expect(unset, "unset").toEqual(["14px", "5px", "12px", "24px"]);
      const sizes = {
        xs: ["12px", "4px", "10px", "20px"],
        sm: unset,
        md: ["16px", "6px", "14px", "28px"],
        lg: ["18px", "7px", "16px", "32px"],
        xl: ["20px", "8px", "18px", "36px"],
      };
      for (const [size, expected] of Object.entries(sizes)) {
        update({ size });
        expect(read(), size).toEqual(expected);
      }
      update({ size: 30 });
      expect(read(), "30").toEqual(["30px", ...unset.slice(1)]);
      update({ size: "2rem" });
      expect(read(), "2rem").toEqual(["32px", ...unset.slice(1)]);
    },
    status: "holds",
  },
  ...(
    [
      ["--toc-size", "size"],
      ["--toc-padding-y", "size"],
      ["--toc-padding-x", "size"],
      ["--toc-depth-offset", "size"],
      ["--toc-bg", "color"],
      ["--toc-color", "color"],
      ["--toc-rail-color", "color"],
      ["--toc-radius", "radius"],
    ] as const
  ).map(([variable, prop]): TableOfContentsEntry => ({
    id: `TableOfContents.variables.${variable.slice("--toc-".length)}`,
    says: `${variable} is on the root and follows the ${prop}`,
    about: `variable ${variable}`,
    fixture: contents({ variant: "light" }),
    assert: ({ root, update }) => {
      const unset = computed(root, variable);
      update({ [prop]: prop === "color" ? "red" : "xl" });
      expect(computed(root, variable), `${variable} is set`).not.toBe("");
      expect(computed(root, variable), `${variable} follows ${prop}`).not.toBe(unset);
    },
    status: "holds",
  })),
];

const lookEntries: TableOfContentsEntry[] = [
  {
    id: "TableOfContents.variant.looks",
    says: "rail, filled, light and none each paint the active control in a look of their own, rail with no variant, and write data-variant on the root and the controls",
    about: "prop variant",
    fixture: contents(calm),
    assert: ({ root, all, update }) => {
      const look = () => {
        const [, active] = all(control);
        return [
          computed(active, "background-color"),
          computed(active, "color"),
          bar(active).content,
        ].join(" ");
      };
      const unset = look();
      const looks = ["rail", "filled", "light", "none"].map((variant) => {
        update({ variant });
        for (const element of [root, ...all(control)]) {
          expect(element.getAttribute("data-variant"), "data-variant").toBe(variant);
        }
        return look();
      });
      expect(new Set(looks).size, "looks").toBe(4);
      expect(looks[0], "the default").toBe(unset);
      const [resting, active] = all(control);
      expect(computed(active, "background-color"), "none").toBe("rgba(0, 0, 0, 0)");
      expect(computed(active, "color"), "none").toBe(computed(resting, "color"));
    },
    status: "holds",
  },
  {
    id: "TableOfContents.color.paints",
    says: "every palette paints the background of filled and the bar of rail in a colour of its own, a CSS colour in that colour, and no color in the primary one",
    about: "prop color",
    fixture: contents({ variant: "filled", ...calm }),
    assert: ({ all, update }) => {
      const read = {
        filled: () => computed(all(control)[1], "background-color"),
        rail: () => bar(all(control)[1]).backgroundColor,
      };
      for (const variant of ["filled", "rail"] as const) {
        update({ variant, color: undefined });
        const unset = read[variant]();
        const painted = paletteNames.map((color) => {
          update({ color });
          return [color, read[variant]()] as const;
        });
        expect(new Set(painted.map(([, colour]) => colour)).size, `${variant}, colours`).toBe(
          paletteNames.length,
        );
        expect(Object.fromEntries(painted)["blue"], `${variant}, the primary`).toBe(unset);
        update({ color: testColours.olive });
        expect(read[variant](), `${variant}, a CSS colour`).toBe(testColours.olive);
      }
      expect(computed(all(control)[0], "background-color"), "not active").toBe("rgba(0, 0, 0, 0)");
    },
    status: "holds",
  },
  {
    id: "TableOfContents.color.auto-contrast",
    says: "autoContrast is on unless false is given: the text on a yellow filled control is the one autoContrast picks",
    about: "prop autoContrast",
    fixture: contents({ variant: "filled", color: "yellow", ...calm }),
    assert: ({ all, update }) => {
      const text = () => computed(all(control)[1], "color");
      const unset = text();
      update({ autoContrast: false });
      expect(text(), "without autoContrast").not.toBe(unset);
      update({ autoContrast: true });
      expect(text(), "with autoContrast").toBe(unset);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.guideline.drawn",
    says: "rail draws a line of one pixel along the start of the list, as a background, which stays while the list scrolls, unless withGuideline is false, and no other variant draws one, a mod beside it or not",
    about: "prop withGuideline",
    fixture: contents({ mod: { compact: true } }),
    assert: ({ root, update }) => {
      expect(root.hasAttribute("data-compact"), "the mod").toBe(true);
      expect(root.hasAttribute("data-with-guideline"), "data-with-guideline").toBe(true);
      expect(line(root), "the line").toMatch(/^linear-gradient\(to right, .+ 1px, /);
      expect(computed(root, "background-attachment"), "while it scrolls").toBe("scroll");
      update({ withGuideline: false });
      expect(root.hasAttribute("data-with-guideline"), "false").toBe(false);
      expect(line(root), "false").toBe("none");
      update({ withGuideline: true, variant: "filled" });
      expect(root.hasAttribute("data-with-guideline"), "filled").toBe(false);
      expect(line(root), "filled").toBe("none");
    },
    status: "holds",
  },
  {
    id: "TableOfContents.guideline.over",
    says: "the guideline shows on each control that is not active too, at the start in both directions, so a bg of the root or the hover of a control leaves it",
    about: "prop withGuideline",
    fixture: contents({ bg: "red" }),
    assert: ({ root, all, update }) => {
      const [resting, active] = all(control);
      expect(line(root), "the background").toBe("none");
      expect(computed(resting, "box-shadow"), "not active").toMatch(/ 1px 0px 0px 0px inset$/);
      expect(computed(active, "box-shadow"), "active").toBe("none");
      update({ dir: "rtl" });
      expect(computed(resting, "box-shadow"), "right to left").toMatch(/ -1px 0px 0px 0px inset$/);
      for (const without of [{ withGuideline: false }, { withGuideline: true, variant: "light" }]) {
        update(without);
        expect(computed(resting, "box-shadow"), "without a guideline").toBe("none");
      }
    },
    status: "holds",
  },
  {
    id: "TableOfContents.guideline.one-line",
    says: "the line of the list is where the line of each control is, inside a padding of the root, and repeats downwards only, so none shows at the end under a border",
    about: "prop withGuideline",
    fixture: contents({ p: 16 }),
    assert: ({ root }) => {
      expect(computed(root, "padding-left"), "the padding").toBe("16px");
      expect(computed(root, "background-origin"), "where it starts").toBe("content-box");
      expect(computed(root, "background-repeat"), "how often").toBe("repeat-y");
    },
    status: "holds",
  },
  {
    id: "TableOfContents.guideline.bar",
    says: "rail draws a bar of two pixels along the active control, over the guideline, and none on another control",
    about: "variable --toc-rail-color",
    fixture: contents(),
    assert: ({ all }) => {
      const [resting, active] = all(control);
      expect(bar(resting).content, "not active").toBe("none");
      expect([bar(active).left, bar(active).width], "the bar").toEqual(["0px", "2px"]);
      expect(bar(active).height, "the height").toBe(computed(active, "height"));
      expect(bar(active).zIndex, "over the line").toBe("1");
    },
    status: "holds",
  },
  {
    id: "TableOfContents.radius.given",
    says: "radius rounds each control, on all corners or, for rail, on the end side only, and follows the theme's defaultRadius",
    about: "prop radius",
    fixture: contents({ variant: "filled", radius: "sm" }),
    assert: ({ all, update }) => {
      const corners = () => {
        const [first] = all(control);
        return ["border-start-start-radius", "border-start-end-radius"].map((corner) =>
          computed(first, corner),
        );
      };
      expect(corners(), "sm").toEqual(["4px", "4px"]);
      update({ radius: 10 });
      expect(corners(), "10").toEqual(["10px", "10px"]);
      update({ variant: "rail" });
      expect(corners(), "rail").toEqual(["0px", "10px"]);
      update({ radius: undefined });
      expect(corners(), "unset").toEqual(["0px", "16px"]);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.root.display",
    says: "each control keeps the width of the list and its place under the one before it when display is flex, grid or block",
    about: "part root",
    fixture: contents({ w: 300 }),
    assert: ({ root, all, update }) => {
      const places = () => {
        const outer = root.getBoundingClientRect();
        return all(control).map((each) => {
          const { left, top, width, height } = each.getBoundingClientRect();
          return [left - outer.left, top - outer.top, width, height].map(Math.round);
        });
      };
      const unset = places();
      expect(unset, "unset").toEqual([
        [0, 0, 300, 30],
        [0, 30, 300, 30],
      ]);
      for (const display of ["flex", "grid", "block"]) {
        update({ display });
        expect(places(), display).toEqual(unset);
      }
    },
    status: "holds",
  },
  {
    id: "TableOfContents.content.long",
    says: "a long text wraps inside the control, a word with no space in it too",
    about: "part control",
    fixture: unread({
      w: 120,
      initialData: [{ depth: 1, value: "installation".repeat(8), id: "long" }],
    }),
    assert: ({ root, all }) => {
      const [long] = all(control);
      expect(long.scrollWidth, "the width").toBeLessThanOrEqual(root.clientWidth);
      expect(long.offsetHeight, "the height").toBeGreaterThan(60);
    },
    status: "holds",
  },
  ...(["rail", "filled", "light"] as const).map((variant): TableOfContentsEntry => ({
    id: `TableOfContents.forced-colors.${variant}`,
    says: `with forced colours the active ${variant} control has a bar in the system's highlight, another has none, and none has an outline`,
    about: "prop variant",
    fixture: contents({ variant, color: "red" }),
    media: { forcedColors: true },
    assert: ({ all }) => {
      const [resting, active] = all(control);
      expect(bar(resting).content, "not active").toBe("none");
      expect([bar(active).content, bar(active).width], "the bar").toEqual(['""', "4px"]);
      expect(bar(active).backgroundColor, "its colour").toBe(systemColor("Highlight"));
      expect(computed(active, "outline-style"), "the outline").toBe("none");
    },
    status: "holds",
  })),
  {
    id: "TableOfContents.forced-colors.guideline",
    says: "with forced colours, which drop a background's image, the guideline is a border of one pixel at the start in the colour of the text, and withGuideline false draws none",
    about: "prop withGuideline",
    fixture: contents(),
    media: { forcedColors: true },
    assert: ({ root, update }) => {
      const border = (side: string) =>
        ["style", "width"].map((part) => computed(root, `border-${side}-${part}`));
      expect(line(root), "the background").toBe("none");
      expect(border("left"), "the line").toEqual(["solid", "1px"]);
      expect(computed(root, "border-left-color"), "its colour").toBe(computed(root, "color"));
      expect(border("right"), "the end").toEqual(["none", "0px"]);
      update({ dir: "rtl" });
      expect(border("right"), "right to left").toEqual(["solid", "1px"]);
      expect(line(root), "the background, right to left").toBe("none");
      update({ withGuideline: false });
      expect(border("right"), "false").toEqual(["none", "0px"]);
    },
    status: "holds",
  },
  {
    id: "TableOfContents.unstyled.keeps",
    says: "unstyled drops the look of both parts and keeps the stable classes, the data attributes and the click",
    about: "every part",
    fixture: contents({ unstyled: true }),
    assert: ({ root, all, classOf }) => {
      const [, active] = all(control);
      expect(computed(root, "display"), "the root").toBe("block");
      expect(line(root), "the guideline").toBe("none");
      expect(active.className, "the control").toContain(classOf(control));
      expect(active.hasAttribute("data-active"), "data-active").toBe(true);
      expect(computed(active, "transform"), "the control").toBe("none");
    },
    status: "holds",
  },
  {
    id: "TableOfContents.accessibility.axe",
    says: "no variant has an accessibility violation, in a labelled navigation landmark",
    about: "every part",
    fixture: contents({ role: "navigation", "aria-label": "On this page" }),
    assert: async ({ axe, update }) => {
      for (const variant of ["rail", "filled", "light", "none"]) {
        update({ variant });
        expect(await axe(), variant).toEqual([]);
      }
    },
    status: "holds",
  },
];

export const tableOfContentsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    ...rootPromises<typeof reference>("TableOfContents", (props) =>
      contents({ size: "lg", ...props }),
    ),
    ...headingEntries,
    ...activeEntries,
    ...offsetEntries,
    ...lookEntries,
  ],
};
