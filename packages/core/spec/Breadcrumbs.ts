import { expect } from "vite-plus/test";
import { atRest, computed, fixture, painted, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { Children, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "separator",
    "separatorMargin",
    "collapse",
    "collapseFrom",
    "minVisibleItems",
    "overflowButtonProps",
    "menuProps",
  ],
  parts: ["root", "breadcrumb", "separator"],
  variables: ["--bc-separator-margin"],
  exports: ["BreadcrumbsEllipsis"],
  polymorphic: false,
} as const satisfies Reference;

const pages = ["Home", "Library", "Data"] as const;

const breadcrumbs = (props: Props = {}, children: Children = pages.map((page) => link(page))) =>
  unbuilt("Breadcrumbs", props, children);

const link = (page: string) => fixture("Link", { href: `#${page}`, class: "spec-link" }, page);

const texts = (elements: readonly HTMLElement[]) => elements.map((element) => element.textContent);

const drawn = ({ root, classOf }: Pick<Rendered, "root" | "classOf">) => {
  const separator = classOf({ part: "separator" });
  return [...root.children].map((child) =>
    child.classList.contains(separator) ? `[${child.textContent}]` : child.textContent,
  );
};

const ellipsis = { of: "Breadcrumbs.Ellipsis", part: "root" } as const;

const shortened = (props: Props = {}) =>
  breadcrumbs({}, [link("Home"), unbuilt("Breadcrumbs.Ellipsis", props), link("Data")]);

const margins = (all: Rendered["all"]) =>
  all({ part: "separator" }).map((separator) => [
    computed(separator, "margin-inline-start"),
    computed(separator, "margin-inline-end"),
  ]);

const both = (length: string) => [
  [length, length],
  [length, length],
];

const spacings = { xs: "8px", sm: "12px", md: "16px", lg: "20px", xl: "32px" } as const;

const levels = ["One", "Two", "Three", "Four", "Five"] as const;

const wideLinks = () =>
  levels.map((level) => unbuilt("Link", { href: `#${level}`, w: 60, mih: 0 }, level));

const collapsing = (props: Props = {}, children: Children = wideLinks()) =>
  breadcrumbs({ collapse: true, w: 200, ...props }, children);

const isDrawn = (element: Element) => element.getClientRects().length > 0;

const openerIn = (root: HTMLElement) => root.querySelector<HTMLButtonElement>("button");

const inThePath = ({ root, classOf }: Pick<Rendered, "root" | "classOf">) => {
  const separator = classOf({ part: "separator" });
  const breadcrumb = classOf({ part: "breadcrumb" });
  return [...root.querySelectorAll(`.${separator}, .${breadcrumb}, button`)]
    .filter(isDrawn)
    .map((each) => {
      if (each.localName === "button") return "...";
      return each.classList.contains(separator) ? ">" : each.textContent;
    });
};

const pathBecomes = (rendered: Pick<Rendered, "root" | "classOf">, expected: readonly string[]) =>
  expect.poll(() => inThePath(rendered)).toEqual(expected);

const menuItems = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];

const openTheMenu = async ({ root }: Pick<Rendered, "root">) => {
  await expect.poll(() => openerIn(root)).not.toBeNull();
  openerIn(root)?.click();
  await expect.poll(() => menuItems().length).toBeGreaterThan(0);
  await atRest();
};

const nothing = [false, true, undefined, null, "", " ", "\n  ", []];

export const breadcrumbsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Breadcrumbs",
      reference,
      fixture: breadcrumbs,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Breadcrumbs", breadcrumbs),
    {
      id: "Breadcrumbs.root.layout",
      says: "the root is a nav that lays its children in a centred row that wraps",
      about: "part root",
      fixture: breadcrumbs(),
      assert: ({ root }) => {
        expect(root.localName, "element").toBe("nav");
        expect(computed(root, "display"), "display").toBe("flex");
        expect(computed(root, "align-items"), "align-items").toBe("center");
        expect(computed(root, "flex-wrap"), "flex-wrap").toBe("wrap");
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.root.name",
      says: "the root is named Breadcrumbs unless aria-label, attributes or the theme names it",
      about: "part root",
      fixture: breadcrumbs(),
      assert: ({ root, update }) => {
        const name = () => root.getAttribute("aria-label");
        expect(name(), "not given").toBe("Breadcrumbs");
        update({ "aria-label": "Path" });
        expect(name(), "given").toBe("Path");
        update({ "aria-label": undefined });
        expect(name(), "taken away").toBe("Breadcrumbs");
        update({ attributes: { root: { "aria-label": "Folder" } } });
        expect(name(), "given by attributes").toBe("Folder");
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.root.name-from-theme",
      says: "aria-label in the theme's defaultProps names the root",
      about: "part root",
      fixture: {
        ...breadcrumbs(),
        provider: {
          unbuilt: {
            theme: { components: { Breadcrumbs: { defaultProps: { "aria-label": "Pfad" } } } },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.getAttribute("aria-label"), "aria-label").toBe("Pfad");
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.root.display",
      says: "with display flex, grid or block no part shrinks to nothing",
      about: "part root",
      fixture: breadcrumbs(),
      assert: ({ all, update }) => {
        for (const display of ["flex", "grid", "block"]) {
          update({ display });
          for (const part of ["breadcrumb", "separator"]) {
            const smallest = all({ part }).map((element) => {
              const { width, height } = element.getBoundingClientRect();
              return Math.min(width, height);
            });
            expect(Math.min(...smallest), `${part} with ${display}`).toBeGreaterThanOrEqual(12);
          }
        }
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.items.separated",
      says: "each child renders in a breadcrumb part of its own, with one separator between each two and none at either end",
      about: "part separator",
      fixture: unbuilt("Breadcrumbs", { children: [...pages] }),
      assert: (rendered) => {
        expect(drawn(rendered), "three children").toEqual(["Home", "[]", "Library", "[]", "Data"]);
        rendered.update({ children: "Home" });
        expect(drawn(rendered), "one child").toEqual(["Home"]);
        rendered.update({ children: ["Home", 0] });
        expect(drawn(rendered), "a text and a number").toEqual(["Home", "[]", "0"]);
        rendered.update({ children: undefined });
        expect(drawn(rendered), "no child").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.items.nothing",
      says: "a child that draws nothing, such as false, null, an empty string or only white space, gets no breadcrumb part and no separator",
      about: "part breadcrumb",
      fixture: unbuilt("Breadcrumbs", { children: [...pages] }),
      assert: (rendered) => {
        rendered.update({ children: ["Home", ...nothing, "Data", ...nothing] });
        expect(drawn(rendered), "children").toEqual(["Home", "[]", "Data"]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.items.element",
      says: "an element child keeps its own tag, class and attributes inside its breadcrumb part",
      about: "part breadcrumb",
      fixture: breadcrumbs(),
      assert: ({ all }) => {
        const links = all({ part: "breadcrumb" }).map((item) => item.querySelector("a.spec-link"));
        expect(
          links.map((given) => given?.getAttribute("href")),
          "each child's href",
        ).toEqual(pages.map((page) => `#${page}`));
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.items.current",
      says: "only a child that the app gives aria-current has it, and its breadcrumb part has none",
      about: "part breadcrumb",
      fixture: breadcrumbs({}, [
        link("Home"),
        unbuilt("Text", { span: true, "aria-current": "page" }, "Data"),
      ]),
      assert: ({ root }) => {
        const marked = [...root.querySelectorAll("[aria-current]")];
        expect(
          marked.map((element) => [element.localName, element.textContent]),
          "marked",
        ).toEqual([["span", "Data"]]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.items.text-size",
      says: "a Link or a Text takes the size of the path's text, which fz on the root changes, unless it has a size of its own",
      about: "part breadcrumb",
      fixture: breadcrumbs({}, [
        link("Home"),
        unbuilt("Text", { size: "xl" }, "Library"),
        unbuilt("Text", { span: true }, "Data"),
      ]),
      assert: ({ all, update }) => {
        const sizes = () =>
          all({ part: "breadcrumb" }).map((item) =>
            computed(item.firstElementChild ?? item, "font-size"),
          );
        expect(sizes(), "not given").toEqual(["14px", "20px", "14px"]);
        update({ fz: 18 });
        expect(sizes(), "fz on the root").toEqual(["18px", "20px", "18px"]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.items.own-colour",
      says: "a style prop of a link wins over the look the path gives it",
      about: "part breadcrumb",
      fixture: breadcrumbs({}, [
        unbuilt("Link", { href: "#home", c: testColours.olive, mih: 60, ta: "end" }, "Home"),
        link("Data"),
      ]),
      assert: ({ all }) => {
        const [first] = all({ part: "breadcrumb" });
        const given = first.firstElementChild ?? first;
        expect(computed(given, "color"), "color").toBe(testColours.olive);
        expect(computed(given, "min-height"), "min-height").toBe("60px");
        expect(computed(given, "text-align"), "text-align").toBe("end");
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.items.one-line",
      says: "a text and a plain link stay on one line in a path that is narrower than they are",
      about: "part breadcrumb",
      fixture: unbuilt("Breadcrumbs", { w: 40, children: ["Design system"] }),
      assert: ({ all, update }) => {
        const plain = document.createElement("a");
        plain.href = "#design";
        plain.textContent = "Design system";
        update({ children: ["Design system", plain] });
        expect(
          all({ part: "breadcrumb" }).map((item) => item.getBoundingClientRect().height),
          "height of one line",
        ).toEqual([20, 20]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.ellipsis.drawn",
      says: "Breadcrumbs carries BreadcrumbsEllipsis as Breadcrumbs.Ellipsis, which stands between two separators and draws three dots as wide as the path's text is high, or the children it is given",
      about: "export BreadcrumbsEllipsis",
      fixture: shortened(),
      assert: (rendered) => {
        const { at, exports, root, update } = rendered;
        expect(Reflect.get(Object(exports.Breadcrumbs), "Ellipsis"), "Ellipsis").toBe(
          exports.BreadcrumbsEllipsis,
        );
        expect(at(ellipsis).querySelectorAll("svg > circle"), "dots").toHaveLength(3);
        const dots = () => at(ellipsis).firstElementChild?.getBoundingClientRect();
        expect([dots()?.width, dots()?.height], "size").toEqual([14, 14]);
        expect(computed(at(ellipsis), "color"), "colour").toBe(computed(root, "color"));
        expect(drawn(rendered), "dots in the path").toEqual(["Home", "[]", "", "[]", "Data"]);
        update({ children: "more" }, 2);
        expect(drawn(rendered), "given").toEqual(["Home", "[]", "more", "[]", "Data"]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.ellipsis.hidden",
      says: "a Breadcrumbs.Ellipsis is hidden from assistive technology unless aria-hidden is given, and takes no focus",
      about: "export BreadcrumbsEllipsis",
      fixture: shortened(),
      assert: ({ at, update }) => {
        const hidden = () => at(ellipsis).getAttribute("aria-hidden");
        expect([hidden(), at(ellipsis).tabIndex], "not given").toEqual(["true", -1]);
        update({ "aria-hidden": undefined }, 2);
        expect(hidden(), "undefined").toBe("true");
        update({ "aria-hidden": "false" }, 2);
        expect(hidden(), "given").toBe("false");
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator.default",
      says: "separator is a chevron of 12 pixels unless given, and points the other way from right to left",
      about: "prop separator",
      fixture: breadcrumbs(),
      assert: ({ root, all, update }) => {
        const chevrons = () =>
          all({ part: "separator" }).map((separator) => {
            const [chevron, ...others] = separator.children;
            expect(others, "beside the chevron").toEqual([]);
            const { width, height } = chevron.getBoundingClientRect();
            return [
              chevron.localName,
              width,
              height,
              new DOMMatrix(computed(chevron, "transform")).a,
            ];
          });
        expect(chevrons(), "left to right").toEqual(Array(2).fill(["svg", 12, 12, 1]));
        update({ dir: "rtl" });
        expect(root.dir, "dir").toBe("rtl");
        expect(chevrons(), "right to left").toEqual(Array(2).fill(["svg", 12, 12, -1]));
        update({ separator: "/" });
        expect(texts(all({ part: "separator" })), "given").toEqual(["/", "/"]);
        update({ separator: undefined, dir: undefined });
        expect(chevrons(), "taken away").toEqual(Array(2).fill(["svg", 12, 12, 1]));
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator.hidden",
      says: "each separator has aria-hidden, also when attributes say otherwise, so assistive technology reads the path alone",
      about: "part separator",
      fixture: breadcrumbs({ attributes: { separator: { "aria-hidden": "false" } } }),
      assert: ({ all }) => {
        expect(
          all({ part: "separator" }).map((separator) => separator.getAttribute("aria-hidden")),
          "aria-hidden",
        ).toEqual(["true", "true"]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator.forced-colors",
      says: "under forced colours the chevron has the system's text colour, in an engine that forces colours",
      about: "part separator",
      fixture: breadcrumbs(),
      media: { forcedColors: true },
      assert: ({ root, all }) => {
        const [separator] = all({ part: "separator" });
        const chevron = separator.firstElementChild ?? separator;
        expect(computed(chevron, "stroke"), "stroke").toBe(
          CSS.supports("forced-color-adjust", "none")
            ? painted(root, "CanvasText", "light", "color")
            : computed(separator, "color"),
        );
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator.text",
      says: "separator given a text or a number draws it between each two children, and a later one replaces it",
      about: "prop separator",
      fixture: breadcrumbs({ separator: "→" }),
      assert: ({ all, update }) => {
        expect(texts(all({ part: "separator" })), "a text").toEqual(["→", "→"]);
        update({ separator: 0 });
        expect(texts(all({ part: "separator" })), "a number").toEqual(["0", "0"]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator.function",
      says: "separator given a function calls it once for each place, so each place holds an element of its own",
      about: "prop separator",
      fixture: breadcrumbs(),
      assert: ({ all, update }) => {
        const made: HTMLElement[] = [];
        update({
          separator: () => {
            const icon = document.createElement("i");
            made.push(icon);
            return icon;
          },
        });
        expect(made.length, "calls").toBe(2);
        expect(
          all({ part: "separator" }).map((separator) => separator.firstElementChild),
          "the element in each place",
        ).toEqual(made);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator.nothing",
      says: "separator given false, true, an empty string or a function that returns null keeps the space of the separator and draws nothing in it",
      about: "prop separator",
      fixture: breadcrumbs(),
      assert: ({ all, update }) => {
        for (const separator of [false, true, "", () => null]) {
          update({ separator });
          expect(texts(all({ part: "separator" })), String(separator)).toEqual(["", ""]);
        }
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator-margin.default",
      says: "a separator stands 4 pixels after a breadcrumb and 6 before the next unless separatorMargin is given",
      about: "prop separatorMargin",
      fixture: breadcrumbs(),
      assert: ({ all }) => {
        expect(margins(all), "margins").toEqual([
          ["4px", "6px"],
          ["4px", "6px"],
        ]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator-margin.scale",
      says: "separatorMargin given each of xs to xl puts that step of the spacing scale on both sides of each separator",
      about: "prop separatorMargin",
      fixture: breadcrumbs(),
      assert: ({ all, update }) => {
        for (const [separatorMargin, length] of Object.entries(spacings)) {
          update({ separatorMargin });
          expect(margins(all), separatorMargin).toEqual(both(length));
        }
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator-margin.length",
      says: "separatorMargin given a number of pixels or a CSS length puts it on both sides of each separator",
      about: "prop separatorMargin",
      fixture: breadcrumbs({ separatorMargin: 24 }),
      assert: ({ all, update }) => {
        expect(margins(all), "24").toEqual(both("24px"));
        update({ separatorMargin: "2rem" });
        expect(margins(all), "2rem").toEqual(both("32px"));
        update({ separatorMargin: 0 });
        expect(margins(all), "0").toEqual(both("0px"));
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.separator-margin.variable",
      says: "separatorMargin sets --bc-separator-margin on the root, and unset it leaves the variable unset",
      about: "variable --bc-separator-margin",
      fixture: breadcrumbs({ separatorMargin: "1em" }),
      assert: ({ root, update }) => {
        expect(computed(root, "--bc-separator-margin"), "given").toBe("1em");
        update({ separatorMargin: undefined });
        expect(computed(root, "--bc-separator-margin"), "unset").toBe("");
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.collapse.fits",
      says: "with collapse the path stays on one line, a button stands for the first links that do not fit, and a path with room has none; without it the path wraps",
      about: "prop collapse",
      fixture: collapsing(),
      assert: async (rendered) => {
        const { root, update } = rendered;
        await pathBecomes(rendered, ["...", ">", "Four", ">", "Five"]);
        expect(root.scrollWidth, "nothing stands out").toBe(root.clientWidth);
        expect(root.clientHeight, "one line").toBe(20);
        update({ w: 400 });
        await pathBecomes(rendered, ["One", ">", "Two", ">", "Three", ">", "Four", ">", "Five"]);
        expect(root.clientHeight, "the height with room").toBe(20);
        update({ w: 200, collapse: false });
        expect(openerIn(root), "without collapse").toBeNull();
        expect(root.clientHeight, "lines without collapse").toBeGreaterThan(40);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.collapse.path-changes",
      says: "a path that gets longer or shorter is fitted again",
      about: "prop collapse",
      fixture: unbuilt("Breadcrumbs", { collapse: true, w: 130, children: ["Home", "Data"] }),
      assert: async (rendered) => {
        await pathBecomes(rendered, ["Home", ">", "Data"]);
        rendered.update({ children: ["Home", "Library", "Design system", "Data"] });
        await pathBecomes(rendered, ["...", ">", "Data"]);
        rendered.update({ children: ["Home"] });
        await pathBecomes(rendered, ["Home"]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.collapse-from.end",
      says: "collapseFrom end puts the last links in the menu, in the order of the path, and its button after the last separator; start puts the first ones there, the nearest one first",
      about: "prop collapseFrom",
      fixture: collapsing({ collapseFrom: "end" }),
      assert: async (rendered) => {
        await pathBecomes(rendered, ["One", ">", "Two", ">", "..."]);
        await openTheMenu(rendered);
        expect(texts(menuItems()), "from the end").toEqual(["Three", "Four", "Five"]);
        rendered.update({ collapseFrom: "start" });
        await pathBecomes(rendered, ["...", ">", "Four", ">", "Five"]);
        if (menuItems().length === 0) await openTheMenu(rendered);
        expect(texts(menuItems()), "from the start").toEqual(["Three", "Two", "One"]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.min-visible-items.stay",
      says: "minVisibleItems keeps that many breadcrumbs in the path where they do not fit, and without it none has to stay",
      about: "prop minVisibleItems",
      fixture: collapsing({ w: 40 }),
      assert: async (rendered) => {
        await pathBecomes(rendered, ["..."]);
        rendered.update({ minVisibleItems: 2 });
        await pathBecomes(rendered, ["...", ">", "Four", ">", "Five"]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.overflow-button.default",
      says: "the button of the menu is named Show collapsed breadcrumbs, draws three dots, and takes a press on an area at least 24 pixels wide and high",
      about: "prop overflowButtonProps",
      fixture: collapsing(),
      assert: async ({ root }) => {
        await expect.poll(() => openerIn(root)?.ariaLabel).toBe("Show collapsed breadcrumbs");
        expect(openerIn(root)?.querySelectorAll("circle"), "dots").toHaveLength(3);
        openerIn(root)?.scrollIntoView({ block: "center" });
        const { x, y, width, height } = openerIn(root)?.getBoundingClientRect() ?? new DOMRect();
        const reached = [-11.5, 0, 11.5].map((offset) =>
          openerIn(root)?.contains(
            document.elementFromPoint(x + width / 2, y + height / 2 + offset),
          ),
        );
        expect(width, "width").toBeGreaterThanOrEqual(24);
        expect(reached, "reached above, on and below the middle").toEqual([true, true, true]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.overflow-button.given",
      says: "overflowButtonProps go to the button of the menu, and its children replace the dots",
      about: "prop overflowButtonProps",
      fixture: collapsing({
        overflowButtonProps: { "aria-label": "More folders", size: 40, children: "+" },
      }),
      assert: async ({ root }) => {
        await expect.poll(() => openerIn(root)?.ariaLabel).toBe("More folders");
        expect(openerIn(root)?.textContent, "children").toBe("+");
        expect(openerIn(root)?.getBoundingClientRect().height, "size").toBe(40);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.menu-props.given",
      says: "menuProps go to the Menu, and win over the place the path gives it",
      about: "prop menuProps",
      fixture: collapsing({ menuProps: { position: "right-start", defaultOpened: true } }),
      assert: async () => {
        await expect.poll(() => menuItems().length, { message: "open" }).toBe(3);
        expect(
          menuItems()[0].closest("[data-position]")?.getAttribute("data-position"),
          "position",
        ).toBe("right-start");
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.collapse.axe",
      says: "a collapsed path with its menu open has no accessibility violation",
      about: "prop collapse",
      fixture: collapsing(),
      assert: async (rendered) => {
        await openTheMenu(rendered);
        expect(await rendered.axe(), "violations").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.ellipsis.axe",
      says: "a path with a Breadcrumbs.Ellipsis has no accessibility violation",
      about: "export BreadcrumbsEllipsis",
      fixture: shortened(),
      assert: async ({ axe }) => {
        expect(await axe(), "violations").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Breadcrumbs.accessibility.axe",
      says: "Breadcrumbs of links has no accessibility violation",
      about: "every part",
      fixture: fixture("Breadcrumbs", {}, pages.map(link)),
      assert: async ({ axe }) => {
        expect(await axe(), "violations").toEqual([]);
      },
      status: "holds",
    },
  ],
};
