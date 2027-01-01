import { expect, vi } from "vite-plus/test";
import {
  atRest,
  computed,
  elementRoot,
  hidden,
  paletteNames,
  pixelsInRem,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import {
  type Children,
  type FunctionEntry,
  type FunctionSpec,
  linkRoot,
  type Props,
  type Reference,
} from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "label",
    "description",
    "leftSection",
    "rightSection",
    "active",
    "color",
    "variant",
    "autoContrast",
    "noWrap",
    "children",
    "opened",
    "defaultOpened",
    "onChange",
    "disableRightSectionRotation",
    "childrenOffset",
    "withGuideline",
    "size",
    "radius",
    "disabled",
    "keepMounted",
    "onClick",
    "onKeyDown",
    "component",
    "renderRoot",
  ],
  parts: ["root", "section", "body", "label", "description", "chevron", "collapse", "children"],
  variables: [
    "--nl-bg",
    "--nl-hover",
    "--nl-color",
    "--nl-rail-color",
    "--nl-rail-icon-color",
    "--nl-radius",
    "--nl-fz",
    "--nl-description-fz",
    "--nl-padding-y",
    "--nl-padding-x",
    "--nl-section-gap",
    "--nl-chevron-size",
    "--nl-offset",
  ],
  exports: [],
} as const satisfies Reference;

type NavLinkEntry = FunctionEntry<typeof reference>;

const leaf = (props: Props = {}) =>
  unbuilt("NavLink", { href: "#nav-link", label: "Reports", ...props });

const nested = (props: Props = {}, children: Children = "Nested links") =>
  typeof children === "string"
    ? leaf({ children, ...props })
    : unbuilt("NavLink", { href: "#nav-link", label: "Reports", ...props }, children);

const withChild = (props: Props = {}) =>
  nested({ defaultOpened: true }, [
    leaf({ label: "Child", href: undefined, children: "Grandchild", ...props }),
  ]);

const everyPart = (props: Props = {}) =>
  nested({ leftSection: "L", description: "Monthly", ...props });

const systemColor = (name: string) => {
  const probe = document.createElement("i");
  probe.style.color = name;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
};

const link = { part: "root" } as const;
const right = '[data-position="right"]';
const left = '[data-position="left"]';

const expanded = (root: HTMLElement) => root.getAttribute("aria-expanded");

function settled(root: HTMLElement, type: "click" | "keydown", event: Event): boolean {
  const seen: { prevented?: boolean } = {};
  const last = () => {
    seen.prevented = event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener(type, last, { once: true });
  root.dispatchEvent(event);
  window.removeEventListener(type, last);
  return seen.prevented ?? event.defaultPrevented;
}

const clicked = (root: HTMLElement) =>
  settled(root, "click", new MouseEvent("click", { bubbles: true, cancelable: true }));

const spacePressed = (root: HTMLElement, repeat = false) =>
  settled(
    root,
    "keydown",
    new KeyboardEvent("keydown", {
      code: "Space",
      key: " ",
      repeat,
      bubbles: true,
      cancelable: true,
    }),
  );

const opens = (root: HTMLElement, value: "true" | "false") =>
  vi.waitFor(() => expect(expanded(root), "aria-expanded").toBe(value));

const onChange = vi.fn();
const onClick = vi.fn();
const onKeyDown = vi.fn();

const shared = sharedSuite({
  component: "NavLink",
  reference,
  fixture: everyPart,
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
    renderRoot: "holds",
    "static classes": "holds",
    "static varsResolver": "foundations 20",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  },
});

const rootEntries: NavLinkEntry[] = [
  {
    id: "NavLink.component.default",
    says: "with no component the root is a link that keeps its href and has no type, aria-expanded, aria-controls or aria-disabled",
    about: "prop component",
    fixture: leaf(),
    assert: ({ root }) => {
      expect(root.localName, "the root").toBe("a");
      expect(root.getAttribute("href"), "href").toBe("#nav-link");
      for (const name of ["type", "aria-expanded", "aria-controls", "aria-disabled"]) {
        expect(root.hasAttribute(name), name).toBe(false);
      }
    },
    status: "holds",
  },
  {
    id: "NavLink.component.parent",
    says: 'with nested links the root is a button with type="button", with an href it stays a link that keeps it, and it is a link again once the nested links are gone',
    about: "prop component",
    fixture: withChild(),
    assert: ({ all, update }) => {
      const [, button] = all(link);
      expect(button.localName, "with nested links").toBe("button");
      expect(button.getAttribute("type"), "type").toBe("button");
      expect(expanded(button), "aria-expanded").toBe("false");
      update({ href: "#nav-link" }, 1);
      const [, withHref] = all(link);
      expect(withHref.localName, "with an href").toBe("a");
      expect(withHref.getAttribute("href"), "href").toBe("#nav-link");
      expect(withHref.hasAttribute("type"), "type of a link").toBe(false);
      expect(expanded(withHref), "aria-expanded of a link").toBe("false");
      update({ href: undefined, children: undefined }, 1);
      expect(all(link)[1].localName, "without nested links").toBe("a");
    },
    status: "holds",
  },
  {
    id: "NavLink.component.given",
    says: "a given component is the root's element, with nested links and without",
    about: "prop component",
    fixture: withChild({ component: "a" }),
    assert: ({ all, update }) => {
      expect(all(link)[1].localName, 'component="a"').toBe("a");
      update({ component: "button", children: undefined }, 1);
      expect(all(link)[1].localName, 'component="button"').toBe("button");
      expect(all(link)[1].getAttribute("type"), "type").toBe("button");
    },
    status: "holds",
  },
  {
    id: "NavLink.component.function",
    says: "component given a function renders what it returns, given the attributes and class NavLink puts on its root, and no type",
    about: "prop component",
    fixture: leaf({ component: elementRoot("article"), "data-given": "given" }),
    assert: ({ root, classOf }) => {
      expect(root.localName, "the root").toBe("article");
      expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
      expect(root.hasAttribute("type"), "type").toBe(false);
      expect(root.classList.contains(classOf(link)), "the part's class").toBe(true);
    },
    status: "holds",
  },
  {
    id: "NavLink.render-root.opens",
    says: "the element renderRoot returns has the root's class and opens the nested links on a click",
    about: "prop renderRoot",
    fixture: nested({ renderRoot: linkRoot }),
    assert: async ({ root, classOf }) => {
      expect(root.getAttribute("href"), "href").toBe("#test-link");
      expect(root.classList.contains(classOf(link)), "the part's class").toBe(true);
      clicked(root);
      await opens(root, "true");
    },
    status: "holds",
  },
  {
    id: "NavLink.content.name",
    says: "label is the link's accessible text, a new one replaces it, and with none the link keeps an empty label part",
    about: "prop label",
    fixture: leaf(),
    assert: ({ root, at, update }) => {
      expect(root.textContent, "the text").toBe("Reports");
      update({ label: "Orders" });
      expect(at({ part: "label" }).textContent, "a new label").toBe("Orders");
      update({ label: undefined });
      expect(at({ part: "label" }).textContent, "no label").toBe("");
    },
    status: "holds",
  },
  {
    id: "NavLink.content.text",
    says: "label and description render in their parts, the description under the label, inside the body",
    about: "prop description",
    fixture: leaf({ description: "Monthly" }),
    assert: ({ at }) => {
      const [body, label, description] = (["body", "label", "description"] as const).map((part) =>
        at({ part }),
      );
      expect([...body.children], "the body").toEqual([label, description]);
      expect(label.textContent, "label").toBe("Reports");
      expect(description.textContent, "description").toBe("Monthly");
      expect(
        description.getBoundingClientRect().top,
        "the description is under the label",
      ).toBeGreaterThanOrEqual(label.getBoundingClientRect().bottom - 1);
    },
    status: "holds",
  },
  {
    id: "NavLink.content.no-wrap",
    says: "a long label and description wrap, and with noWrap each is one line cut with an ellipsis",
    about: "prop noWrap",
    fixture: leaf({ w: 120, label: "word ".repeat(12), description: "text ".repeat(12) }),
    assert: ({ at, update }) => {
      const body = at({ part: "body" });
      const wrapped = body.getBoundingClientRect().height;
      expect(body.hasAttribute("data-no-wrap"), "data-no-wrap").toBe(false);
      update({ noWrap: true });
      expect(body.hasAttribute("data-no-wrap"), "data-no-wrap").toBe(true);
      expect(body.getBoundingClientRect().height, "the height").toBeLessThan(wrapped / 2);
      for (const part of ["body", "description"]) {
        expect(computed(at({ part }), "text-overflow"), part).toBe("ellipsis");
        expect(computed(at({ part }), "white-space"), part).toBe("nowrap");
      }
    },
    status: "holds",
  },
];

const sectionEntries: NavLinkEntry[] = [
  {
    id: "NavLink.sections.given",
    says: 'leftSection renders before the body in a section with data-position="left", and rightSection after it in one with data-position="right"',
    about: "prop leftSection",
    fixture: leaf({ leftSection: "L", rightSection: "R" }),
    assert: ({ root, at }) => {
      expect(
        [...root.children].map((each) => [each.getAttribute("data-position"), each.textContent]),
        "the sections",
      ).toEqual([
        ["left", "L"],
        [null, "Reports"],
        ["right", "R"],
      ]);
      expect(root.children[1], "the body").toBe(at({ part: "body" }));
    },
    status: "holds",
  },
  {
    id: "NavLink.sections.nothing",
    says: "a section of null, false or an empty string renders no section, in place of the chevron too, and 0 renders",
    about: "prop rightSection",
    fixture: nested(),
    assert: ({ root, update, all }) => {
      for (const nothing of [null, false, ""]) {
        update({ leftSection: nothing, rightSection: nothing });
        const what = JSON.stringify(nothing);
        expect(root.querySelector(left), `a leftSection of ${what}`).toBeNull();
        expect(root.querySelector(right), `a rightSection of ${what}`).toBeNull();
        expect(all({ part: "chevron" }), `the chevron beside ${what}`).toHaveLength(0);
      }
      update({ leftSection: 0, rightSection: 0 });
      expect(root.querySelector(left)?.textContent, "a leftSection of 0").toBe("0");
      expect(root.querySelector(right)?.textContent, "a rightSection of 0").toBe("0");
    },
    status: "holds",
  },
  {
    id: "NavLink.sections.chevron",
    says: "a link with nested links shows a chevron hidden from assistive technology, one without shows none, and rightSection takes its place",
    about: "part chevron",
    fixture: nested(),
    assert: ({ root, at, all, update }) => {
      expect(
        at({ part: "chevron" }).querySelector("svg")?.getAttribute("aria-hidden"),
        "the chevron's icon",
      ).toBe("true");
      update({ rightSection: "R" });
      expect(all({ part: "chevron" }), "with a rightSection").toHaveLength(0);
      expect(root.querySelector(right)?.textContent, "the rightSection").toBe("R");
      update({ rightSection: undefined, children: undefined });
      expect(root.querySelector(right), "with no nested links").toBeNull();
    },
    status: "holds",
  },
  {
    id: "NavLink.sections.rotation",
    says: "the right section has data-rotate and turns a quarter while the nested links are open, and disableRightSectionRotation keeps it still",
    about: "prop disableRightSectionRotation",
    fixture: nested({ rightSection: "R", defaultOpened: true, styles: { section: still.style } }),
    assert: async ({ root, update }) => {
      const section = root.querySelector(right);
      if (section === null) throw new Error("the link has no right section.");
      expect(section.hasAttribute("data-rotate"), "open").toBe(true);
      expect(computed(section, "transform"), "open").toMatch(/^matrix\(0, 1, -1, 0/);
      update({ disableRightSectionRotation: true });
      expect(section.hasAttribute("data-rotate"), "kept still").toBe(false);
      expect(computed(section, "transform"), "kept still").toBe("none");
      update({ disableRightSectionRotation: false });
      clicked(root);
      await opens(root, "false");
      expect(section.hasAttribute("data-rotate"), "closed").toBe(false);
    },
    status: "holds",
  },
];

const activeEntries: NavLinkEntry[] = [
  {
    id: "NavLink.active.data",
    says: 'active writes data-active on the root and the description, writes no aria-current, and paints the root as aria-current="page" does',
    about: "prop active",
    fixture: leaf({ description: "Monthly", ...still }),
    assert: ({ root, at, update }) => {
      const look = () => [computed(root, "background-color"), computed(root, "color")];
      const rest = look();
      update({ active: true });
      const active = look();
      expect(root.hasAttribute("data-active"), "data-active").toBe(true);
      expect(at({ part: "description" }).hasAttribute("data-active"), "description").toBe(true);
      expect(root.hasAttribute("aria-current"), "aria-current").toBe(false);
      expect(active, "the active look").not.toEqual(rest);
      update({ active: false, "aria-current": "page" });
      expect(root.hasAttribute("data-active"), "data-active after false").toBe(false);
      expect(look(), 'the look of aria-current="page"').toEqual(active);
    },
    status: "holds",
  },
  {
    id: "NavLink.active.color",
    says: "every palette paints an active filled link in a colour of its own, a CSS colour paints it in that colour, no color in the primary one, and a link that is not active in none",
    about: "prop color",
    fixture: leaf({ active: true, variant: "filled", ...still }),
    assert: ({ root, update }) => {
      const unset = computed(root, "background-color");
      const painted = paletteNames.map((color) => {
        update({ color });
        return [color, computed(root, "background-color")] as const;
      });
      expect(new Set(painted.map(([, colour]) => colour)).size, "colours").toBe(
        paletteNames.length,
      );
      expect(Object.fromEntries(painted)["blue"], "the primary colour").toBe(unset);
      update({ color: testColours.olive });
      expect(computed(root, "background-color"), "a CSS colour").toBe(testColours.olive);
      update({ active: false });
      expect(computed(root, "background-color"), "not active").toBe("rgba(0, 0, 0, 0)");
    },
    status: "holds",
  },
  {
    id: "NavLink.active.variants",
    says: "filled, light, subtle and rail each paint an active link in a look of their own, and light is the one with no variant",
    about: "prop variant",
    fixture: leaf({ active: true, ...still }),
    assert: ({ root, update }) => {
      const look = () => [computed(root, "background-color"), computed(root, "color")].join(" ");
      const unset = look();
      const painted = ["filled", "light", "subtle", "rail"].map((variant) => {
        update({ variant });
        expect(root.getAttribute("data-variant"), "data-variant").toBe(variant);
        return look();
      });
      expect(new Set(painted).size, "looks").toBe(4);
      expect(painted[1], "the default").toBe(unset);
    },
    status: "holds",
  },
  {
    id: "NavLink.active.auto-contrast",
    says: "autoContrast is on unless false is given: an active filled yellow link's text is the one autoContrast picks",
    about: "prop autoContrast",
    fixture: leaf({ active: true, variant: "filled", color: "yellow", ...still }),
    assert: ({ root, update }) => {
      const unset = computed(root, "color");
      update({ autoContrast: false });
      expect(computed(root, "color"), "the text without autoContrast").not.toBe(unset);
      update({ autoContrast: true });
      expect(computed(root, "color"), "the text with autoContrast").toBe(unset);
    },
    status: "holds",
  },
  ...(["--nl-bg", "--nl-hover", "--nl-color"] as const).map((variable): NavLinkEntry => ({
    id: `NavLink.active.variable-${variable.slice("--nl-".length)}`,
    says: `${variable} is on the root and follows the color`,
    about: `variable ${variable}`,
    fixture: leaf(),
    assert: ({ root, update }) => {
      const unset = computed(root, variable);
      expect(unset, `${variable} is set`).not.toBe("");
      update({ color: "red" });
      expect(computed(root, variable), `${variable} follows color`).not.toBe(unset);
    },
    status: "holds",
  })),
];

const nestedEntries: NavLinkEntry[] = [
  {
    id: "NavLink.nested.toggle",
    says: "a click opens closed nested links and a second one closes them: aria-expanded, data-expanded and the panel follow",
    about: "prop children",
    fixture: nested(),
    assert: async ({ root, at }) => {
      expect(expanded(root), "aria-expanded at first").toBe("false");
      expect(root.hasAttribute("data-expanded"), "data-expanded at first").toBe(false);
      expect(at({ part: "children" }).checkVisibility(), "the links at first").toBe(false);
      clicked(root);
      await opens(root, "true");
      expect(root.hasAttribute("data-expanded"), "data-expanded").toBe(true);
      await vi.waitFor(() =>
        expect(at({ part: "children" }).checkVisibility(), "the links").toBe(true),
      );
      clicked(root);
      await opens(root, "false");
      expect(root.hasAttribute("data-expanded"), "data-expanded after").toBe(false);
    },
    status: "holds",
  },
  {
    id: "NavLink.nested.default-opened",
    says: "defaultOpened opens the nested links at first, and a click closes them",
    about: "prop defaultOpened",
    fixture: nested({ defaultOpened: true }),
    assert: async ({ root, at }) => {
      expect(expanded(root), "aria-expanded").toBe("true");
      expect(root.hasAttribute("data-expanded"), "data-expanded").toBe(true);
      expect(at({ part: "children" }).checkVisibility(), "the links").toBe(true);
      clicked(root);
      await opens(root, "false");
    },
    status: "holds",
  },
  {
    id: "NavLink.nested.controlled",
    says: "opened shows what it says over defaultOpened: a click asks onChange for the opposite each time and moves nothing, a second click before the app answers asks for the opposite of the first, and a new opened moves them",
    about: "prop opened",
    fixture: nested({ opened: true, defaultOpened: false, onChange }),
    assert: async ({ root, update }) => {
      onChange.mockClear();
      expect(expanded(root), "aria-expanded").toBe("true");
      clicked(root);
      await atRest();
      clicked(root);
      clicked(root);
      await atRest();
      expect(onChange.mock.calls, "onChange").toEqual([[false], [false], [true]]);
      expect(expanded(root), "aria-expanded after the clicks").toBe("true");
      update({ opened: false });
      await opens(root, "false");
    },
    status: "holds",
  },
  {
    id: "NavLink.nested.on-change",
    says: "onChange is called once a press with the state it asks for, and not when opened changes or a link without nested links is pressed",
    about: "prop onChange",
    fixture: nested({ onChange }),
    assert: async ({ root, update }) => {
      onChange.mockClear();
      clicked(root);
      await opens(root, "true");
      spacePressed(root);
      await opens(root, "false");
      expect(onChange.mock.calls, "onChange").toEqual([[true], [false]]);
      update({ opened: true });
      await opens(root, "true");
      update({ children: undefined });
      clicked(root);
      expect(onChange, "after").toHaveBeenCalledTimes(2);
    },
    status: "holds",
  },
  {
    id: "NavLink.nested.wiring",
    says: "aria-controls names the panel right after the link, which holds the nested links, and is there while they are closed",
    about: "part collapse",
    fixture: nested(),
    assert: ({ root, at }) => {
      const panel = document.getElementById(root.getAttribute("aria-controls") ?? "");
      expect(panel, "the panel").toBe(root.nextElementSibling);
      expect(panel, "the collapse part").toBe(at({ part: "collapse" }));
      expect(panel?.contains(at({ part: "children" })), "the children part").toBe(true);
      expect(at({ part: "children" }).textContent, "the links").toBe("Nested links");
    },
    status: "holds",
  },
  {
    id: "NavLink.nested.given-aria",
    says: "aria-expanded, aria-controls and aria-disabled stay while the consumer gives them undefined or null, and a written one wins, given as a prop or in attributes",
    about: "part root",
    fixture: nested({ disabled: true }),
    assert: ({ root, update }) => {
      const names = ["aria-expanded", "aria-controls", "aria-disabled"] as const;
      const each = (value: string | null | undefined) =>
        Object.fromEntries(names.map((name) => [name, value]));
      const read = () => names.map((name) => root.getAttribute(name));
      const own = read();
      expect(own, "its own").not.toContain(null);
      for (const nothing of [undefined, null]) {
        update({ ...each(nothing), attributes: { root: each(nothing) } });
        expect(read(), `given ${String(nothing)}`).toEqual(own);
      }
      update({ ...each(undefined), attributes: { root: each("false") } });
      expect(read(), "in attributes").toEqual(["false", "false", "false"]);
      update({ ...each("true"), attributes: undefined });
      expect(read(), "as a prop").toEqual(["true", "true", "true"]);
    },
    status: "holds",
  },
  {
    id: "NavLink.nested.panel-id",
    says: "aria-controls names a panel that attributes gives an id of its own",
    about: "part collapse",
    fixture: nested({ attributes: { collapse: { id: "reports" } } }),
    assert: ({ root, at }) => {
      expect(root.getAttribute("aria-controls"), "aria-controls").toBe("reports");
      expect(at({ part: "collapse" }).id, "the panel").toBe("reports");
    },
    status: "holds",
  },
  {
    id: "NavLink.nested.nothing",
    says: "children of null, false or an empty string are no nested links: no panel, no aria-expanded and no chevron, and data-expanded still says opened",
    about: "prop children",
    fixture: leaf({ opened: true }),
    assert: ({ root, all, update }) => {
      for (const nothing of [undefined, null, false, ""]) {
        update({ children: nothing });
        const what = String(nothing);
        expect(root.nextElementSibling, `a panel for ${what}`).toBeNull();
        expect(root.hasAttribute("aria-expanded"), `aria-expanded for ${what}`).toBe(false);
        expect(root.hasAttribute("aria-controls"), `aria-controls for ${what}`).toBe(false);
        expect(all({ part: "chevron" }), `a chevron for ${what}`).toHaveLength(0);
        expect(root.hasAttribute("data-expanded"), `data-expanded for ${what}`).toBe(true);
      }
      update({ children: "Later" });
      expect(expanded(root), "aria-expanded once links arrive").toBe("true");
    },
    status: "holds",
  },
  {
    id: "NavLink.nested.kept",
    says: "closed nested links stay in the document, hidden and out of the tab order, and keepMounted false takes them out",
    about: "prop keepMounted",
    fixture: nested({}, [leaf({ label: "Child" })]),
    assert: async ({ root, all, update }) => {
      const panel = root.nextElementSibling;
      expect(all(link), "both links").toHaveLength(2);
      expect(all(link)[1].checkVisibility(), "the nested one").toBe(false);
      update({ keepMounted: false });
      expect(all(link), "with keepMounted false").toHaveLength(1);
      expect(root.nextElementSibling, "the empty panel").toBe(panel);
      clicked(root);
      await opens(root, "true");
      await vi.waitFor(() => expect(all(link), "opened").toHaveLength(2));
    },
    status: "holds",
  },
  {
    id: "NavLink.nested.levels",
    says: "a press on a nested link opens its own links and leaves the link around it as it is",
    about: "prop children",
    fixture: nested({ defaultOpened: true }, [nested({ label: "Child" }, "Grandchild")]),
    assert: async ({ all }) => {
      const [outer, inner] = all(link);
      clicked(inner);
      await opens(inner, "true");
      expect(expanded(outer), "the link around it").toBe("true");
      clicked(outer);
      await opens(outer, "false");
      expect(expanded(inner), "the nested one").toBe("true");
    },
    status: "holds",
  },
];

const pressEntries: NavLinkEntry[] = [
  {
    id: "NavLink.press.follows",
    says: "a click on a link without nested links follows it, and one on a link with them does not",
    about: "prop children",
    fixture: leaf(),
    assert: ({ root, update }) => {
      expect(clicked(root), "prevented without nested links").toBe(false);
      update({ children: "Nested links" });
      expect(clicked(root), "prevented with nested links").toBe(true);
    },
    status: "holds",
  },
  {
    id: "NavLink.press.space",
    says: "Space opens and closes the nested links of a link and does not scroll the page, does nothing without them, and is left to the click of a button",
    about: "prop children",
    fixture: withChild({ href: "#nav-link" }),
    assert: async ({ all, update }) => {
      const child = () => all(link)[1];
      expect(spacePressed(child()), "prevented with nested links").toBe(true);
      await opens(child(), "true");
      expect(spacePressed(child()), "prevented at the second press").toBe(true);
      await opens(child(), "false");
      update({ children: undefined }, 1);
      expect(spacePressed(child()), "prevented without nested links").toBe(false);
      update({ children: "Grandchild", component: "button" }, 1);
      expect(spacePressed(child()), "prevented on a button").toBe(false);
      await atRest();
      expect(expanded(child()), "aria-expanded of a button").toBe("false");
    },
    status: "holds",
  },
  {
    id: "NavLink.press.held-space",
    says: "Space held down on a link opens its nested links once and never scrolls the page",
    about: "prop children",
    fixture: nested({ onChange }),
    assert: async ({ root }) => {
      onChange.mockClear();
      expect(spacePressed(root), "prevented at the press").toBe(true);
      await opens(root, "true");
      for (const time of [1, 2, 3]) {
        expect(spacePressed(root, true), `prevented at repeat ${time}`).toBe(true);
        await atRest();
      }
      expect(expanded(root), "aria-expanded").toBe("true");
      expect(onChange.mock.calls, "onChange").toEqual([[true]]);
    },
    status: "holds",
  },
  {
    id: "NavLink.press.handlers",
    says: "onClick runs before a click moves the nested links and onKeyDown before Space does, and Space calls no onClick",
    about: "prop onClick",
    fixture: nested({ onClick, onKeyDown, onChange }),
    assert: async ({ root }) => {
      for (const each of [onClick, onKeyDown, onChange]) each.mockClear();
      clicked(root);
      await opens(root, "true");
      spacePressed(root);
      await opens(root, "false");
      expect([onClick, onKeyDown, onChange].map((each) => each.mock.calls.length)).toEqual([
        1, 1, 2,
      ]);
      const order = (each: typeof onClick) => each.mock.invocationCallOrder[0];
      expect(order(onClick), "onClick first").toBeLessThan(order(onChange));
      expect(order(onKeyDown), "onKeyDown before the second change").toBeLessThan(
        onChange.mock.invocationCallOrder[1],
      );
    },
    status: "holds",
  },
  {
    id: "NavLink.press.prevented",
    says: "a handler that prevents the default of a click or of Space leaves the nested links as they are",
    about: "prop onKeyDown",
    fixture: nested({
      onClick: (event: Event) => event.preventDefault(),
      onKeyDown: (event: Event) => event.preventDefault(),
      onChange,
    }),
    assert: async ({ root }) => {
      onChange.mockClear();
      clicked(root);
      spacePressed(root);
      await atRest();
      expect(expanded(root), "aria-expanded").toBe("false");
      expect(onChange, "onChange").not.toHaveBeenCalled();
    },
    status: "holds",
    decision: "Q511",
  },
  {
    id: "NavLink.disabled.data",
    says: 'disabled writes data-disabled and aria-disabled="true" on the root and no disabled attribute, keeps the pointer on it and keeps it focusable, and false undoes it',
    about: "prop disabled",
    fixture: leaf({ disabled: true }),
    assert: ({ root, update }) => {
      expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
      expect(root.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
      expect(root.hasAttribute("disabled"), "disabled").toBe(false);
      expect(computed(root, "pointer-events"), "pointer-events").toBe("auto");
      root.focus();
      expect(document.activeElement, "the focused element").toBe(root);
      update({ disabled: false });
      expect(root.hasAttribute("data-disabled"), "data-disabled after false").toBe(false);
      expect(root.hasAttribute("aria-disabled"), "aria-disabled after false").toBe(false);
    },
    status: "holds",
  },
  {
    id: "NavLink.disabled.press",
    says: "a disabled link is not followed, calls no onClick and leaves its nested links as they are, on a click and on Space",
    about: "prop disabled",
    fixture: leaf({ disabled: true, onClick, onChange }),
    assert: async ({ root, update }) => {
      onClick.mockClear();
      onChange.mockClear();
      expect(clicked(root), "prevented without nested links").toBe(true);
      update({ children: "Nested links" });
      expect(clicked(root), "prevented with nested links").toBe(true);
      spacePressed(root);
      await atRest();
      expect(expanded(root), "aria-expanded").toBe("false");
      expect(onClick, "onClick").not.toHaveBeenCalled();
      expect(onChange, "onChange").not.toHaveBeenCalled();
    },
    status: "holds",
  },
  {
    id: "NavLink.theme.active-class",
    says: "a theme's activeClassName is on a link in place of the movement of a press, and not on a disabled one, and an empty one leaves the movement out",
    about: "part root",
    fixture: unbuilt("OsechiProvider", { theme: { activeClassName: "own-active" } }, [
      unbuilt("Box", {}, [
        leaf({ href: "#reports", label: "Reports" }),
        leaf({ href: "#orders", label: "Orders", disabled: true }),
      ]),
    ]),
    assert: ({ container, update }) => {
      const held = () =>
        [...container.querySelectorAll(".own-active")].map((element) => element.textContent);
      expect(held()).toEqual(["Reports"]);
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

const offsetSteps = { xs: "8px", sm: "12px", md: "16px", lg: "20px", xl: "32px" } as const;
const sizes = ["xs", "sm", "md", "lg", "xl"] as const;
const iconSides = { xs: 14, sm: 16, md: 18, lg: 20, xl: 22 } as const;
const indent = (element: HTMLElement) => computed(element, "padding-inline-start");
const startOf = (element: HTMLElement) => element.getBoundingClientRect().left;
const guideline = (element: HTMLElement) => getComputedStyle(element, "::before");

const corners = (element: HTMLElement) =>
  ["start-start", "end-start", "start-end", "end-end"].map((corner) =>
    computed(element, `border-${corner}-radius`),
  );

const icon = (side: number) => () => {
  const drawn = document.createElement("span");
  drawn.style.width = `${side}px`;
  return drawn;
};

const sizeVariables = [
  "--nl-fz",
  "--nl-description-fz",
  "--nl-padding-y",
  "--nl-padding-x",
  "--nl-section-gap",
  "--nl-chevron-size",
] as const;

const lookEntries: NavLinkEntry[] = [
  {
    id: "NavLink.size.scale",
    says: "each step of size makes the text, the description, the space around them, the gap to a section and the chevron larger, and sm is the one with no size",
    about: "prop size",
    fixture: everyPart(),
    assert: ({ root, at, update }) => {
      const read = () => [
        computed(root, "font-size"),
        computed(at({ part: "description" }), "font-size"),
        computed(root, "padding-top"),
        computed(root, "padding-inline-start"),
        computed(root, "column-gap"),
        computed(at({ part: "chevron" }), "width"),
      ];
      const unset = read();
      const steps = sizes.map((size) => {
        update({ size });
        expect(root.getAttribute("data-size"), "data-size").toBe(size);
        return read().map(Number.parseFloat);
      });
      update({ size: "sm" });
      expect(read(), "the default").toEqual(unset);
      for (const [step, lengths] of steps.entries()) {
        if (step === 0) continue;
        for (const [at, length] of lengths.entries()) {
          expect(length, `${sizes[step]}, length ${at}`).toBeGreaterThan(steps[step - 1][at]);
        }
      }
    },
    status: "holds",
  },
  ...sizeVariables.map((variable): NavLinkEntry => ({
    id: `NavLink.size.variable-${variable.slice("--nl-".length)}`,
    says: `${variable} is on the root, follows a named size, and takes a size that is a length`,
    about: `variable ${variable}`,
    fixture: everyPart(),
    assert: ({ root, update }) => {
      const unset = computed(root, variable);
      update({ size: "xl" });
      expect(computed(root, variable), "xl").not.toBe(unset);
      update({ size: 20 });
      expect(computed(root, variable), "20").toBe(pixelsInRem(20));
    },
    status: "holds",
  })),
  {
    id: "NavLink.radius.given",
    says: "radius takes a key of the radius scale, a number or a length, and rail rounds the end side only",
    about: "prop radius",
    fixture: leaf({ radius: "lg" }),
    assert: ({ root, update }) => {
      expect(corners(root), "lg").toEqual(Array(4).fill("8px"));
      update({ radius: 5 });
      expect(corners(root), "5").toEqual(Array(4).fill("5px"));
      update({ variant: "rail" });
      expect(corners(root), "rail").toEqual(["0px", "0px", "5px", "5px"]);
    },
    status: "holds",
  },
  {
    id: "NavLink.radius.vars",
    says: "vars gives --nl-radius over radius",
    about: "variable --nl-radius",
    fixture: leaf({ radius: "lg", vars: () => ({ root: { "--nl-radius": "5px" } }) }),
    assert: ({ root }) => {
      expect(corners(root), "the corners").toEqual(Array(4).fill("5px"));
    },
    status: "holds",
  },
  {
    id: "NavLink.offset.size",
    says: "with no childrenOffset the label of a nested link starts where the label of its parent does, at every size with an icon of that size",
    about: "prop size",
    fixture: nested({ defaultOpened: true }, [leaf({ label: "Child" })]),
    assert: ({ all, update }) => {
      for (const size of sizes) {
        update({ size, leftSection: icon(iconSides[size]) });
        update({ size }, 1);
        const [parent, child] = all({ part: "label" });
        const paddings = all(link).map((each) => Number.parseFloat(indent(each)));
        expect(startOf(child) - paddings[1], size).toBeCloseTo(startOf(parent) - paddings[0], 1);
      }
    },
    status: "holds",
  },
  {
    id: "NavLink.offset.theme-scale",
    says: "under a theme's scale the label of a nested link still starts where the label of its parent does, at every size with an icon that the scale reaches",
    about: "prop size",
    fixture: {
      ...nested({ defaultOpened: true }, [leaf({ label: "Child" })]),
      provider: { props: { theme: { scale: 2 } } },
    },
    assert: ({ all, update }) => {
      for (const size of sizes) {
        update({ size, leftSection: icon(iconSides[size] * 2) });
        update({ size }, 1);
        const [parent, child] = all({ part: "label" });
        const paddings = all(link).map((each) => Number.parseFloat(indent(each)));
        expect(startOf(child) - paddings[1], size).toBeCloseTo(startOf(parent) - paddings[0], 1);
      }
    },
    status: "holds",
  },
  {
    id: "NavLink.offset.theme-step",
    says: "childrenOffset takes a step that the theme adds to the spacing scale",
    about: "prop childrenOffset",
    fixture: {
      ...nested({ childrenOffset: "huge" }),
      provider: { props: { theme: { spacing: { huge: "80px" } } } },
    },
    assert: ({ at }) => {
      expect(indent(at({ part: "children" })), "huge").toBe("80px");
    },
    status: "holds",
  },
  {
    id: "NavLink.offset.scale",
    says: "childrenOffset indents the nested links by a step of the spacing scale, a number of pixels or a length, over the indent of size",
    about: "prop childrenOffset",
    fixture: nested({ size: "xl" }),
    assert: ({ at, update }) => {
      const links = at({ part: "children" });
      expect(indent(links), "no childrenOffset").toBe("40px");
      for (const [childrenOffset, length] of Object.entries(offsetSteps)) {
        update({ childrenOffset });
        expect(indent(links), childrenOffset).toBe(length);
      }
      update({ childrenOffset: 0 });
      expect(indent(links), "0").toBe("0px");
      update({ childrenOffset: "3rem" });
      expect(indent(links), "3rem").toBe("48px");
    },
    status: "holds",
  },
  {
    id: "NavLink.offset.levels",
    says: "links nested deeper have the indent of their own parent and not that of the link around it",
    about: "variable --nl-offset",
    fixture: nested({ childrenOffset: 40 }, [
      nested({ label: "Child" }, "Grandchild"),
      nested({ label: "Other", childrenOffset: 0 }, "Grandchild"),
    ]),
    assert: ({ all }) => {
      expect(all({ part: "children" }).map(indent), "the indents").toEqual(["40px", "28px", "0px"]);
    },
    status: "holds",
  },
  {
    id: "NavLink.guideline.drawn",
    says: "withGuideline draws a line of one pixel along the nested links, 3 pixels before their indent, and at it for rail",
    about: "prop withGuideline",
    fixture: nested({ defaultOpened: true }),
    assert: ({ at, update }) => {
      const links = at({ part: "children" });
      expect(links.hasAttribute("data-with-guideline"), "data-with-guideline").toBe(false);
      expect(guideline(links).content, "without").toBe("none");
      update({ withGuideline: true });
      expect(links.hasAttribute("data-with-guideline"), "data-with-guideline").toBe(true);
      expect(guideline(links).width, "the width").toBe("1px");
      expect(guideline(links).height, "the height").toBe(computed(links, "height"));
      expect(guideline(links).insetInlineStart, "the place").toBe("25px");
      update({ variant: "rail" });
      expect(links.getAttribute("data-variant"), "data-variant").toBe("rail");
      expect(guideline(links).insetInlineStart, "the place for rail").toBe("28px");
    },
    status: "holds",
  },
  {
    id: "NavLink.root.display",
    says: "the sections and the body stay in one row, each centred down it, with the right section at the end, when display is flex or inline-flex",
    about: "part root",
    fixture: leaf({ description: "Monthly", leftSection: "L", rightSection: "R", w: 300 }),
    assert: ({ root, update }) => {
      const places = () => {
        const outer = root.getBoundingClientRect();
        return [...root.children].map((child) => {
          const { left: start, top, width, height } = child.getBoundingClientRect();
          return [start - outer.left, top + height / 2 - outer.top, width].map(Math.round);
        });
      };
      const unset = places();
      expect(new Set(unset.map(([, middle]) => middle)).size, "one row").toBe(1);
      expect(unset[2][0] + unset[2][2], "the end of the right section").toBe(292);
      for (const display of ["flex", "inline-flex"]) {
        update({ display });
        expect(places(), display).toEqual(unset);
      }
    },
    status: "holds",
  },
  ...(["light", "filled", "subtle", "rail"] as const).map((variant): NavLinkEntry => ({
    id: `NavLink.forced-colors.${variant}`,
    says: `with forced colours an active ${variant} link and its left section are painted as the system paints a chosen item, with no box of the engine's own behind the text, by active and by aria-current, and one that is not active is not`,
    about: "prop active",
    fixture: leaf({ variant, active: true, color: "red", leftSection: "L", ...still }),
    media: { forcedColors: true },
    assert: ({ root, at, update }) => {
      const section = root.querySelector(left);
      if (section === null) throw new Error("the link has no left section.");
      const label = at({ part: "label" });
      const painted = () => [
        computed(root, "background-color"),
        computed(root, "color"),
        computed(section, "color"),
        computed(label, "color"),
        ...[root, section, label].map((element) => computed(element, "forced-color-adjust")),
      ];
      const text = systemColor("HighlightText");
      const adjusts = CSS.supports("forced-color-adjust", "none")
        ? ["auto", "none", "none"]
        : ["", "", ""];
      const chosen = [systemColor("Highlight"), text, text, text, ...adjusts];
      expect(painted(), "active").toEqual(chosen);
      update({ active: false });
      expect(painted()[0], "not active").not.toBe(chosen[0]);
      update({ "aria-current": "page" });
      expect(painted(), 'aria-current="page"').toEqual(chosen);
    },
    status: "holds",
  })),
  {
    id: "NavLink.forced-colors.lines",
    says: "with forced colours the bar of rail takes the system's colour for chosen text and the guideline the one for text, and neither has an outline",
    about: "every part",
    fixture: nested({ variant: "rail", active: true, withGuideline: true, defaultOpened: true }),
    media: { forcedColors: true },
    assert: ({ root, at }) => {
      const lines = [root, at({ part: "children" })].map((element) => {
        const { backgroundColor, outlineStyle } = getComputedStyle(element, "::before");
        return [backgroundColor, outlineStyle];
      });
      expect(lines, "the bar and the guideline").toEqual([
        [systemColor("HighlightText"), "none"],
        [systemColor("CanvasText"), "none"],
      ]);
    },
    status: "holds",
  },
  {
    id: "NavLink.rail.bar",
    says: "rail draws a bar of 2 pixels along the start side of an active link, on the right in right-to-left text, and none on one that is not active",
    about: "prop variant",
    fixture: leaf({ variant: "rail" }),
    assert: ({ root, update }) => {
      const bar = () => getComputedStyle(root, "::before");
      expect(bar().content, "not active").toBe("none");
      update({ active: true });
      expect([bar().left, bar().width], "left to right").toEqual(["0px", "2px"]);
      expect(bar().height, "the height").toBe(computed(root, "height"));
      update({ dir: "rtl" });
      expect(bar().right, "right to left").toBe("0px");
    },
    status: "holds",
  },
  {
    id: "NavLink.rail.color",
    says: "rail paints its bar in the color, in the primary one with none, and leaves the text as it is",
    about: "variable --nl-rail-color",
    fixture: leaf({ variant: "rail", active: true }),
    assert: ({ root, update }) => {
      const bar = () => getComputedStyle(root, "::before").backgroundColor;
      const [unset, text] = [bar(), computed(root, "color")];
      update({ color: "blue" });
      expect(bar(), "the primary colour").toBe(unset);
      update({ color: "red" });
      expect(bar(), "red").not.toBe(unset);
      update({ color: testColours.olive });
      expect(bar(), "a CSS colour").toBe(testColours.olive);
      expect(computed(root, "color"), "the text").toBe(text);
    },
    status: "holds",
  },
  {
    id: "NavLink.rail.icon",
    says: "rail paints the left section of an active link as light paints its text, and no other section, link or variant so",
    about: "variable --nl-rail-icon-color",
    fixture: leaf({
      variant: "rail",
      active: true,
      color: testColours.olive,
      leftSection: "L",
      rightSection: "R",
    }),
    assert: ({ root, update }) => {
      const colourOf = (section: string) => {
        const found = root.querySelector(section);
        if (found === null) throw new Error(`the link has no ${section}`);
        return computed(found, "color");
      };
      const painted = colourOf(left);
      expect(colourOf(right), "the right one").toBe(computed(root, "color"));
      update({ active: false });
      expect(colourOf(left), "not active").toBe(computed(root, "color"));
      update({ active: true, variant: "light" });
      expect(painted, "the left one, as the text of light").toBe(computed(root, "color"));
      expect(colourOf(left), "light").toBe(computed(root, "color"));
    },
    status: "holds",
  },
  {
    id: "NavLink.rail.icon-without-props",
    says: "rail paints the left section of a link that attributes or mod makes the active one, as it does for active",
    about: "variable --nl-rail-icon-color",
    fixture: leaf({ variant: "rail", active: true, color: testColours.olive, leftSection: "L" }),
    assert: ({ root, update }) => {
      const icon = () => {
        const section = root.querySelector(left);
        if (section === null) throw new Error("the link has no left section.");
        return computed(section, "color");
      };
      const painted = icon();
      update({ active: undefined });
      expect(icon(), "not active").not.toBe(painted);
      update({ attributes: { root: { "aria-current": "page" } } });
      expect(icon(), "aria-current in attributes").toBe(painted);
      update({ attributes: undefined, mod: { active: true } });
      expect(icon(), "active in mod").toBe(painted);
    },
    status: "holds",
  },
  {
    id: "NavLink.offset.vars",
    says: "vars gives --nl-offset for the children part over childrenOffset",
    about: "variable --nl-offset",
    fixture: nested({
      childrenOffset: "xl",
      vars: () => ({ children: { "--nl-offset": "5px" } }),
    }),
    assert: ({ at }) => {
      expect(indent(at({ part: "children" })), "the indent").toBe("5px");
    },
    status: "holds",
  },
  {
    id: "NavLink.unstyled.keeps",
    says: "unstyled drops the look of every part and keeps the stable classes, the data attributes, the chevron and the opening",
    about: "every part",
    fixture: everyPart({ unstyled: true, active: true }),
    assert: async ({ root, at, classOf }) => {
      expect(computed(root, "display"), "the root").toBe("inline");
      expect(computed(root, "background-color"), "the root").toBe("rgba(0, 0, 0, 0)");
      expect(indent(at({ part: "children" })), "the children part").toBe("0px");
      expect(root.classList.contains(classOf(link)), "the part's class").toBe(true);
      expect(root.hasAttribute("data-active"), "data-active").toBe(true);
      expect(at({ part: "chevron" }).querySelector("svg"), "the chevron").not.toBeNull();
      clicked(root);
      await opens(root, "true");
      await vi.waitFor(() =>
        expect(at({ part: "children" }).checkVisibility(), "the links").toBe(true),
      );
    },
    status: "holds",
  },
  {
    id: "NavLink.accessibility.axe",
    says: "a link, one with a description and open nested links, an active one and a disabled one have no accessibility violation",
    about: "every part",
    fixture: nested({ description: "Monthly", defaultOpened: true }, [
      leaf({ label: "Child", active: true, "aria-current": "page" }),
      leaf({ label: "Second child", description: "Weekly" }),
    ]),
    assert: async ({ axe, update }) => {
      expect(await axe(), "open").toEqual([]);
      update({ disabled: true });
      expect(await axe(), "disabled").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "NavLink.root.hides-alone",
    says: "a style prop and the hidden attribute reach the link and not the panel after it",
    about: "part root",
    fixture: nested({ defaultOpened: true, hidden: true }),
    assert: ({ root, at }) => {
      expect(hidden(root), "the link").toBe(true);
      expect(at({ part: "children" }).checkVisibility(), "the nested links").toBe(true);
    },
    status: "holds",
  },
];

export const navLinkSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    ...rootPromises<typeof reference>("NavLink", (props) => leaf({ size: "lg", ...props })),
    ...rootEntries,
    ...sectionEntries,
    ...activeEntries,
    ...nestedEntries,
    ...pressEntries,
    ...lookEntries,
  ],
};
