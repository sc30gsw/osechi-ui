import { expect, vi } from "vite-plus/test";
import { atRest, computed, fixture, tabs, unbuilt, pixelsInRem } from "#/spec/fixtures.ts";
import type {
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import {
  expectStyleProps,
  layoutStatuses,
  settled,
  sharedSuite,
  stylePropCases,
} from "#/spec/shared.ts";

const reference = {
  props: [
    "value",
    "defaultValue",
    "onChange",
    "loop",
    "activateTabWithKeyboard",
    "allowTabDeactivation",
    "id",
    "leftSection",
    "rightSection",
    "disabled",
    "tabIndex",
    "orientation",
    "keepMounted",
    "keepMountedMode",
    "variant",
    "placement",
    "inverted",
    "color",
    "radius",
    "autoContrast",
    "grow",
    "justify",
  ],
  parts: ["root", "list", "tab", "tabSection", "tabLabel", "panel"],
  variables: ["--tabs-color", "--tabs-radius", "--tabs-text-color", "--tabs-justify"],
  exports: ["TabsList", "TabsTab", "TabsPanel"],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

const tab = { of: "TabsTab", part: "root" } as const;
const panels = { of: "TabsPanel", part: "root" } as const;
const list = { of: "TabsList", part: "root" } as const;

function dataOf(elements: readonly HTMLElement[], name: string): (string | null)[] {
  return elements.map((element) => element.getAttribute(name));
}

function reach(part: string) {
  return {
    classes: { [part]: "given-on-tabs" },
    styles: { [part]: { "--given-on-tabs": "1" } },
    attributes: { [part]: { "data-given-on-tabs": "" } },
  };
}

function reached(element: HTMLElement): void {
  expect(element.classList.contains("given-on-tabs"), "the class given on Tabs").toBe(true);
  expect(element.style.getPropertyValue("--given-on-tabs"), "the style given on Tabs").toBe("1");
  expect(element.hasAttribute("data-given-on-tabs"), "the attribute given on Tabs").toBe(true);
}

const { "mod over the component's data attributes": _behaviourWrites, ...sharedStatuses } =
  layoutStatuses;

type TabsEntry = FunctionEntry<typeof reference>;

type Member = "TabsList" | "TabsTab" | "TabsPanel";

type Given = { readonly [Name in "root" | Member]?: Props };

const breakpointMd = 992;

const values = ["a", "b", "c"] as const;

function given(props: Given, disabled: readonly string[] = []): Node<"Tabs"> {
  return unbuilt("Tabs", { defaultValue: "a", ...props.root }, [
    unbuilt(
      "TabsList",
      { "aria-label": "Sections", ...props.TabsList },
      values.map((value, index) =>
        unbuilt(
          "TabsTab",
          { value, disabled: disabled.includes(value), ...(index === 0 ? props.TabsTab : {}) },
          `Tab ${value}`,
        ),
      ),
    ),
    ...values.map((value, index) =>
      unbuilt(
        "TabsPanel",
        { value, ...(index === 0 ? props.TabsPanel : {}) },
        `Panel ${value.toUpperCase()}`,
      ),
    ),
  ]);
}

function themed(built: Fixture, components: Props): Fixture {
  return { ...built, provider: { unbuilt: { theme: { components } } } };
}

function inScheme(scheme: "light" | "dark", built: Fixture): Fixture {
  return { ...built, provider: { props: { defaultColorScheme: scheme } } };
}

function hidden(element: HTMLElement): boolean {
  return getComputedStyle(element).display === "none";
}

function selectedIn(tabs: readonly HTMLElement[]): number[] {
  return tabs.flatMap((each, index) => (each.ariaSelected === "true" ? [index] : []));
}

function focusedIn(tabs: readonly HTMLElement[]): number {
  return tabs.findIndex((each) => each === document.activeElement);
}

function stopsIn(tabs: readonly HTMLElement[]): number[] {
  return tabs.flatMap((each, index) => (each.tabIndex === 0 ? [index] : []));
}

function pressed(key: string): boolean {
  return !(document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

const corners = [
  "border-start-start-radius",
  "border-start-end-radius",
  "border-end-start-radius",
  "border-end-end-radius",
] as const;

type Corner = (typeof corners)[number];

type JoinedPanel = {
  readonly id: string;
  readonly when: string;
  readonly given: Given;
  readonly square: Corner | undefined;
};

const joinedPanels: readonly JoinedPanel[] = [
  {
    id: "first",
    when: "the first tab is selected",
    given: {},
    square: "border-start-start-radius",
  },
  {
    id: "middle",
    when: "a tab between two others is selected",
    given: { root: { defaultValue: "b" } },
    square: undefined,
  },
  {
    id: "centred",
    when: "the first tab of a centred list is selected",
    given: { TabsList: { justify: "center" } },
    square: undefined,
  },
  {
    id: "own-variant",
    when: "the first tab is selected and has a look of its own",
    given: { TabsTab: { variant: "pills" } },
    square: undefined,
  },
  {
    id: "own-list",
    when: "the first tab is selected and the list has a look of its own",
    given: { TabsList: { variant: "pills" } },
    square: undefined,
  },
  {
    id: "spread-first",
    when: "the first tab of a list spread from edge to edge is selected",
    given: { TabsList: { justify: "space-between" } },
    square: "border-start-start-radius",
  },
  {
    id: "spread-last",
    when: "the last tab of a list spread from edge to edge is selected",
    given: { root: { defaultValue: "c" }, TabsList: { justify: "space-between" } },
    square: "border-start-end-radius",
  },
  {
    id: "end",
    when: "the last tab of a list at the end is selected",
    given: { root: { defaultValue: "c" }, TabsList: { justify: "flex-end" } },
    square: "border-start-end-radius",
  },
  {
    id: "last-at-the-start",
    when: "the last tab of a list at the start is selected",
    given: { root: { defaultValue: "c" } },
    square: undefined,
  },
  {
    id: "grown-first",
    when: "the first tab of a grown list is selected, whatever its justify",
    given: { TabsList: { grow: true, justify: "center" } },
    square: "border-start-start-radius",
  },
  {
    id: "grown-last",
    when: "the last tab of a grown list is selected",
    given: { root: { defaultValue: "c" }, TabsList: { grow: true } },
    square: "border-start-end-radius",
  },
  {
    id: "inverted-first",
    when: "the first tab of an inverted list is selected",
    given: { root: { inverted: true } },
    square: "border-end-start-radius",
  },
  {
    id: "inverted-last",
    when: "the last tab of a grown, inverted list is selected",
    given: { root: { inverted: true, defaultValue: "c" }, TabsList: { grow: true } },
    square: "border-end-end-radius",
  },
  {
    id: "left-first",
    when: "the first tab of a vertical list is selected",
    given: { root: { orientation: "vertical" } },
    square: "border-start-start-radius",
  },
  {
    id: "left-last",
    when: "the last tab of a vertical list is selected",
    given: { root: { orientation: "vertical", defaultValue: "c" } },
    square: "border-end-start-radius",
  },
  {
    id: "right-first",
    when: "the first tab of a vertical list on the right is selected",
    given: { root: { orientation: "vertical", placement: "right" } },
    square: "border-start-end-radius",
  },
  {
    id: "right-last",
    when: "the last tab of a vertical list on the right is selected",
    given: {
      root: { orientation: "vertical", placement: "right", defaultValue: "c" },
    },
    square: "border-end-end-radius",
  },
];

type Walk = {
  readonly id: `Tabs.keys.${string}`;
  readonly says: string;
  readonly about: TabsEntry["about"];
  readonly root?: Props;
  readonly disabled?: readonly string[];
  readonly rightToLeft?: true;
  readonly members?: Omit<Given, "root">;
  readonly from?: number;
  readonly steps: readonly (readonly [key: string, focused: number, selected: number | null])[];
};

function walked({
  id,
  says,
  about,
  root = {},
  disabled,
  rightToLeft,
  members: parts = {},
  from = 0,
  steps,
}: Walk): TabsEntry {
  return {
    id,
    says,
    about,
    fixture: given(
      { ...parts, root: { ...root, ...(rightToLeft ? { dir: "rtl" } : {}) } },
      disabled,
    ),
    assert: async ({ all }) => {
      all(tab)[from].focus();
      for (const [key, focused, selected] of steps) {
        pressed(key);
        await vi.waitFor(() =>
          expect(
            { focused: focusedIn(all(tab)), selected: selectedIn(all(tab)) },
            `after ${key}`,
          ).toEqual({ focused, selected: selected === null ? [] : [selected] }),
        );
      }
    },
    status: "holds",
  };
}

const members = [
  { member: "TabsList", area: "list", about: "part list" },
  { member: "TabsTab", area: "tab", about: "part tab" },
  { member: "TabsPanel", area: "panel", about: "part panel" },
] as const;

function memberEntries({ member, area, about }: (typeof members)[number]): TabsEntry[] {
  const address = { of: member, part: "root" } as const;
  const name = `Tabs.${member.slice("Tabs".length)}`;
  let element: unknown;
  return [
    {
      id: `Tabs.${area}.consumer-props`,
      says: `${name} takes class, a ref and an attribute it does not read on its own element, beside its stable class`,
      about,
      fixture: given({
        [member]: {
          class: "spec-consumer",
          "data-given": "given",
          ref: (received: unknown) => (element = received),
        },
      }),
      assert: ({ at, classOf, container }) => {
        const own = at(address);
        expect(own.classList.contains("spec-consumer"), "class").toBe(true);
        expect(own.classList.contains(classOf(address)), "its stable class").toBe(true);
        expect(
          own.classList.contains(classOf({ part: area })),
          "the stable class of the part of Tabs",
        ).toBe(true);
        expect([...container.querySelectorAll("[data-given]")], "data-given").toEqual([own]);
        expect(element, "the element ref receives").toBe(own);
      },
      status: "holds",
    },
    {
      id: `Tabs.${area}.style`,
      says: `${name} takes style as a list of an object and a function of the theme, a later one winning`,
      about,
      fixture: given({
        [member]: {
          style: [
            { "scroll-margin-top": "1px", "scroll-margin-left": "2px" },
            (theme: unknown) => ({ "scroll-margin-top": theme === undefined ? "4px" : "3px" }),
          ],
        },
      }),
      assert: ({ at }) => {
        expect(computed(at(address), "scroll-margin-top"), "the later one").toBe("3px");
        expect(computed(at(address), "scroll-margin-left"), "the earlier one").toBe("2px");
      },
      status: "holds",
    },
    {
      id: `Tabs.${area}.visibility`,
      says: `${name} is hidden by hiddenFrom at its breakpoint and above, by visibleFrom below it, and by lightHidden in the light scheme alone`,
      about,
      fixture: inScheme(
        "light",
        fixture("Box", {}, [
          given({ [member]: { hiddenFrom: "md" } }),
          given({ [member]: { visibleFrom: "md" } }),
          given({ [member]: { lightHidden: true } }),
          given({ [member]: { darkHidden: true } }),
        ]),
      ),
      assert: async ({ container, classOf, atWidth }) => {
        const roots = [...container.querySelectorAll(`.${classOf({ of: "Tabs", part: "root" })}`)];
        const each = () =>
          roots.map((one) => {
            const own = one.querySelector<HTMLElement>(`.${classOf(address)}`);
            return own !== null && hidden(own);
          });
        await atWidth(breakpointMd, () =>
          expect(each(), "at md").toEqual([true, false, true, false]),
        );
        await atWidth(breakpointMd - 1, () =>
          expect(each(), "below md").toEqual([false, true, true, false]),
        );
      },
      status: "holds",
    },
    {
      id: `Tabs.${area}.style-props`,
      says: `each style prop given to ${name} sets its properties on its own element`,
      about,
      fixture: fixture(
        "Box",
        {},
        stylePropCases.map(([prop, value]) => given({ [member]: { [prop]: value } })),
      ),
      assert: ({ container, classOf }) => {
        const roots = [...container.querySelectorAll(`.${classOf({ of: "Tabs", part: "root" })}`)];
        expect(roots.length, "one Tabs for each").toBe(stylePropCases.length);
        for (const [index, [prop, , properties, expected]] of stylePropCases.entries()) {
          const own = roots[index]?.querySelector<HTMLElement>(`.${classOf(address)}`);
          if (!own) throw new Error(`${name} is not on the page for ${prop}.`);
          expect(
            properties.map((property) => settled(own, property)),
            prop,
          ).toEqual(properties.map(() => expected));
        }
      },
      status: "holds",
    },
    {
      id: `Tabs.${area}.data`,
      says: `${name} writes data-variant from its own variant, data-size from a named size, and mod's data attributes from a string, a record or a list of both`,
      about,
      fixture: given({
        [member]: {
          variant: "own",
          size: "xs",
          mod: ["one", { "data-two": "2", camelCase: "v", off: false }],
        },
      }),
      assert: ({ at }) => {
        const { variant, size, one, two, camelCase, off } = at(address).dataset;
        expect({ variant, size, one, two, camelCase, off }, "data attributes").toEqual({
          variant: "own",
          size: "xs",
          one: "",
          two: "2",
          camelCase: "v",
          off: undefined,
        });
      },
      status: "holds",
    },
    {
      id: `Tabs.${area}.styles-api`,
      says: `${name}'s own classes, styles, attributes and vars reach its root after what Tabs gives the ${area} part`,
      about,
      fixture: given({
        root: {
          classes: { [area]: "from-tabs" },
          styles: { [area]: { "scroll-margin-top": "1px", "scroll-margin-left": "1px" } },
        },
        [member]: {
          classes: { root: "from-the-member" },
          styles: { root: { "scroll-margin-top": "2px" } },
          attributes: { root: { "data-own": "own" } },
          vars: () => ({ root: { "--spec-own": "own" } }),
        },
      }),
      assert: ({ at }) => {
        const own = at(address);
        expect(own.matches(".from-tabs.from-the-member"), "both classes").toBe(true);
        expect(computed(own, "scroll-margin-top"), "its own style").toBe("2px");
        expect(computed(own, "scroll-margin-left"), "the style from Tabs").toBe("1px");
        expect(own.dataset.own, "attributes").toBe("own");
        expect(computed(own, "--spec-own"), "vars").toBe("own");
      },
      status: "holds",
    },
    {
      id: `Tabs.${area}.theme-defaults`,
      says: `a theme's ${member} defaults fill the props ${name} leaves unset, and its own win`,
      about,
      fixture: themed(given({ [member]: { "data-b": "own" } }), {
        [member]: { defaultProps: { "data-a": "theme", "data-b": "theme" } },
      }),
      assert: ({ at }) => {
        const { a, b } = at(address).dataset;
        expect({ a, b }, "the theme's, then its own").toEqual({ a: "theme", b: "own" });
      },
      status: "holds",
    },
    {
      id: `Tabs.${area}.extend-with-props`,
      says: `${member}.extend gives back the entry it is given, and ${member}.withProps gives a component`,
      about,
      fixture: given({}),
      assert: ({ exports }) => {
        const entry = { defaultProps: {} };
        const { extend, withProps } = Object(exports[member]);
        expect(Reflect.apply(extend, undefined, [entry]), "extend").toBe(entry);
        expect(typeof Reflect.apply(withProps, undefined, [{}]), "withProps").toBe("function");
      },
      status: "holds",
    },
    {
      id: `Tabs.${area}.static-classes`,
      says: `${member}.classes maps its root to its stable class`,
      about,
      fixture: given({}),
      assert: ({ exports, classOf }) => {
        expect(Reflect.get(Object(exports[member]), "classes"), "static classes").toMatchObject({
          root: classOf(address),
        });
      },
      status: { until: "foundations 19", fails: "static classes: expected undefined to match" },
    },
    {
      id: `Tabs.${area}.outside`,
      says: `${name} rendered outside Tabs throws, and the message names it and Tabs`,
      about,
      fixture: fixture("Box", {}),
      assert: ({ exports, update }) => {
        const thrown = vi.fn();
        const rendersOutside = () => {
          try {
            Reflect.apply(Object(exports[member]), undefined, [{ value: "a" }]);
          } catch (error) {
            thrown(String(error));
          }
          return {};
        };
        update({ style: rendersOutside });
        expect(thrown, "outside Tabs").toHaveBeenCalledWith(
          `Error: ${name} must be rendered inside Tabs.`,
        );
      },
      status: "holds",
    },
  ];
}

function thrownBy({ update }: Rendered, component: unknown, props: Props): string {
  let message = "nothing thrown";
  update({
    children: () => {
      try {
        return Reflect.apply(Object(component), undefined, [props]);
      } catch (error) {
        message = String(error);
        return null;
      }
    },
  });
  return message;
}

const onChange = vi.fn();

const heard = vi.fn();

function shownTabs(all: Rendered["all"]) {
  return {
    selected: selectedIn(all(tab)),
    shown: all(panels).flatMap((each, index) => (each.checkVisibility() ? [index] : [])),
  };
}

export const tabsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Tabs",
      reference,
      fixture: (props) => given({ root: props, TabsTab: { leftSection: "L" } }),
      statuses: sharedStatuses,
    }),
    {
      id: "Tabs.list.orientation-horizontal",
      says: "a horizontal tab list carries no aria-orientation, horizontal being the default",
      about: "prop orientation",
      fixture: tabs(),
      assert: ({ at }) => {
        expect(at(list).hasAttribute("aria-orientation"), "aria-orientation").toBe(false);
      },
      status: "holds",
      decision: "Q168",
    },
    {
      id: "Tabs.list.orientation-vertical",
      says: 'orientation="vertical" puts aria-orientation="vertical" on the tab list',
      about: "prop orientation",
      fixture: tabs({ root: { orientation: "vertical" } }),
      assert: ({ at }) => {
        expect(at(list).getAttribute("aria-orientation"), "aria-orientation").toBe("vertical");
      },
      status: "holds",
      decision: "Q168",
    },
    {
      id: "Tabs.panel.focusable",
      says: "the selected tab's panel takes focus: it is in the tab order, with tabindex 0",
      about: "export TabsPanel",
      fixture: tabs(),
      assert: ({ at }) => {
        expect(at(panels).tabIndex, "the selected panel's tabindex").toBe(0);
      },
      status: "holds",
      decision: "Q168",
    },
    {
      id: "Tabs.aria.controls",
      says: "once mounted, each tab names its panel by aria-controls",
      about: "export TabsTab",
      fixture: tabs(),
      assert: ({ all }) => {
        expect(
          all(tab).map((tab) => tab.getAttribute("aria-controls")),
          "aria-controls",
        ).toEqual(all(panels).map((panel) => panel.id));
      },
      status: "holds",
      decision: "Q168",
    },
    {
      id: "Tabs.keep-mounted.display-none",
      says: 'keepMounted with keepMountedMode="display-none" keeps an inactive panel\'s content and writes display: none on it',
      about: "prop keepMountedMode",
      fixture: tabs({ root: { keepMounted: true, keepMountedMode: "display-none" } }),
      assert: ({ all }) => {
        const [active, inactive] = all(panels);
        expect(inactive.textContent, "the inactive panel").toBe("Panel B");
        expect(inactive.style.display, "the inactive panel's display").toBe("none");
        expect(active.style.display, "the active panel's display").toBe("");
      },
      status: "holds",
      decision: "Q171",
    },
    {
      id: "Tabs.keep-mounted.activity",
      says: 'keepMounted with keepMountedMode="activity" keeps an inactive panel\'s content, hidden by the hidden attribute',
      about: "prop keepMounted",
      fixture: tabs({ root: { keepMounted: true, keepMountedMode: "activity" } }),
      assert: ({ all, root }) => {
        const inactive = all(panels)[1];
        expect(inactive.textContent, "the inactive panel").toBe("Panel B");
        expect(inactive.hidden, "the inactive panel is hidden").toBe(true);
        expect(inactive.style.display, "the inactive panel's display").toBe("");
        expect(root.hasAttribute("keepmountedmode"), "keepMountedMode on the root").toBe(false);
      },
      status: "holds",
      decision: "Q171",
    },
    ...(["pills", "inset", "pill-compact", "contained", "enclosed"] as const).map(
      (variant): TabsEntry => ({
        id: `Tabs.variant.${variant}`,
        says: `variant="${variant}" puts data-variant="${variant}" on the root, the list and every tab`,
        about: "prop variant",
        fixture: tabs({ root: { variant } }),
        assert: ({ root, at, all }) => {
          expect(dataOf([root, at(list), ...all(tab)], "data-variant"), "data-variant").toEqual([
            variant,
            variant,
            variant,
            variant,
          ]);
        },
        status: "holds",
      }),
    ),
    ...joinedPanels.map(({ id, when, given: props, square }): TabsEntry => ({
      id: `Tabs.variant.enclosed.${id}`,
      says: `the panel of an enclosed Tabs has ${square === undefined ? "four round corners" : `a square ${square} and three round corners`} when ${when}`,
      about: "prop variant",
      fixture: given({ ...props, root: { variant: "enclosed", ...props.root } }),
      assert: ({ at }) => {
        const style = getComputedStyle(at(panels));
        expect(
          corners.filter((corner) => style.getPropertyValue(corner) === "0px"),
          "the square corners",
        ).toEqual(square === undefined ? [] : [square]);
      },
      status: "holds",
    })),
    {
      id: "Tabs.variant.default",
      says: 'with no variant, the root, the list and every tab carry data-variant="default"',
      about: "prop variant",
      fixture: tabs(),
      assert: ({ root, at, all }) => {
        expect(dataOf([root, at(list), ...all(tab)], "data-variant"), "data-variant").toEqual([
          "default",
          "default",
          "default",
          "default",
        ]);
      },
      status: "holds",
    },
    {
      id: "Tabs.placement.right",
      says: 'placement="right" on a vertical Tabs puts data-placement="right" on the root, the list and every tab',
      about: "prop placement",
      fixture: tabs({ root: { orientation: "vertical", placement: "right" } }),
      assert: ({ root, at, all }) => {
        expect(dataOf([root, at(list), ...all(tab)], "data-placement"), "data-placement").toEqual([
          "right",
          "right",
          "right",
          "right",
        ]);
      },
      status: "holds",
    },
    {
      id: "Tabs.placement.default",
      says: "a vertical Tabs is placed left unless told, and a horizontal Tabs carries no data-placement",
      about: "prop placement",
      fixture: tabs({ root: { orientation: "vertical" } }),
      assert: ({ root, at, all, update }) => {
        expect(dataOf([root, at(list), ...all(tab)], "data-placement"), "data-placement").toEqual([
          "left",
          "left",
          "left",
          "left",
        ]);
        update({ orientation: "horizontal", placement: "right" });
        expect(
          dataOf([root, at(list), ...all(tab)], "data-placement"),
          "data-placement when horizontal",
        ).toEqual([null, null, null, null]);
      },
      status: "holds",
    },
    {
      id: "Tabs.inverted.horizontal-only",
      says: "inverted on a horizontal Tabs puts data-inverted on the root, the list and every tab, and on a vertical one puts it nowhere",
      about: "prop inverted",
      fixture: tabs({ root: { inverted: true } }),
      assert: ({ root, at, all, update }) => {
        expect(dataOf([root, at(list), ...all(tab)], "data-inverted"), "data-inverted").toEqual([
          "",
          "",
          "",
          "",
        ]);
        update({ orientation: "vertical" });
        expect(
          dataOf([root, at(list), ...all(tab)], "data-inverted"),
          "data-inverted when vertical",
        ).toEqual([null, null, null, null]);
      },
      status: "holds",
    },
    {
      id: "Tabs.color.root",
      says: "color sets --tabs-color on the root to the colour, and the tabs take it",
      about: "prop color",
      fixture: tabs({ root: { color: "#123456" } }),
      assert: ({ root, all }) => {
        expect(computed(root, "--tabs-color"), "the root's --tabs-color").toBe("#123456");
        expect(computed(all(tab)[1], "--tabs-color"), "a tab's --tabs-color").toBe("#123456");
      },
      status: "holds",
    },
    {
      id: "Tabs.tab.color",
      says: "a tab's color sets --tabs-color on that tab only",
      about: "variable --tabs-color",
      fixture: tabs({ root: { color: "#123456" }, firstTab: { color: "#654321" } }),
      assert: ({ all }) => {
        expect(
          all(tab).map((each) => computed(each, "--tabs-color")),
          "each tab's --tabs-color",
        ).toEqual(["#654321", "#123456"]);
      },
      status: "holds",
    },
    {
      id: "Tabs.auto-contrast.off",
      says: "autoContrast={false} makes --tabs-text-color white, and with autoContrast on it follows the colour",
      about: "prop autoContrast",
      fixture: tabs({ root: { color: "#123456", autoContrast: false } }),
      assert: ({ root, update }) => {
        expect(computed(root, "--tabs-text-color"), "--tabs-text-color").toBe("#fff");
        update({ autoContrast: undefined });
        expect(computed(root, "--tabs-text-color"), "--tabs-text-color with autoContrast").toMatch(
          /#123456/,
        );
      },
      status: "holds",
    },
    {
      id: "Tabs.color.unset",
      says: "with no color, --tabs-color and --tabs-text-color are unset, so each variant paints its own default",
      about: "variable --tabs-text-color",
      fixture: tabs(),
      assert: ({ root }) => {
        expect(
          [computed(root, "--tabs-color"), computed(root, "--tabs-text-color")],
          "--tabs-color and --tabs-text-color",
        ).toEqual(["", ""]);
      },
      status: "holds",
    },
    {
      id: "Tabs.color.no-colour",
      says: "a color that is no colour, or null, on Tabs or on a Tab writes nothing: --tabs-color and --tabs-text-color stay unset",
      about: "prop color",
      fixture: tabs({ root: { variant: "pills" }, unbuiltFirstTab: { color: "nope" } }),
      assert: ({ root, all, update }) => {
        const written = () =>
          [root, ...all(tab)].flatMap((each) => [
            computed(each, "--tabs-color"),
            computed(each, "--tabs-text-color"),
          ]);
        expect(written(), "with a Tab's color nope").toEqual(["", "", "", "", "", ""]);
        update({ color: "nope" });
        expect(written(), "with color nope on Tabs").toEqual(["", "", "", "", "", ""]);
        update({ color: null });
        expect(written(), "with color null on Tabs").toEqual(["", "", "", "", "", ""]);
      },
      status: "holds",
    },
    {
      id: "Tabs.radius.value",
      says: "radius sets --tabs-radius on the root: a key is its step and a number of pixels is rem",
      about: "prop radius",
      fixture: tabs({ root: { radius: 8 } }),
      assert: ({ root, update }) => {
        expect(computed(root, "--tabs-radius"), "--tabs-radius").toBe(pixelsInRem(8));
        update({ radius: "xs" });
        expect(computed(root, "--tabs-radius"), "--tabs-radius from a key").not.toBe("0.5rem");
      },
      status: "holds",
    },
    {
      id: "Tabs.radius.unset",
      says: "with no radius, --tabs-radius is unset, so the theme's default radius applies",
      about: "variable --tabs-radius",
      fixture: tabs(),
      assert: ({ root }) => {
        expect(computed(root, "--tabs-radius"), "--tabs-radius").toBe("");
      },
      status: "holds",
    },
    {
      id: "Tabs.list.grow",
      says: "Tabs.List grow puts data-grow on the list",
      about: "prop grow",
      fixture: tabs({ list: { grow: true } }),
      assert: ({ at }) => {
        expect(at(list).getAttribute("data-grow"), "data-grow").toBe("");
      },
      status: "holds",
    },
    {
      id: "Tabs.list.justify",
      says: "Tabs.List justify sets --tabs-justify on the list",
      about: "prop justify",
      fixture: tabs({ list: { justify: "center" } }),
      assert: ({ at }) => {
        expect(computed(at(list), "--tabs-justify"), "--tabs-justify").toBe("center");
      },
      status: "holds",
    },
    {
      id: "Tabs.list.justify-default",
      says: "with no justify, --tabs-justify is unset, so the tabs start the list",
      about: "variable --tabs-justify",
      fixture: tabs(),
      assert: ({ at }) => {
        expect(computed(at(list), "--tabs-justify"), "--tabs-justify").toBe("");
      },
      status: "holds",
    },
    {
      id: "Tabs.members.list",
      says: "classes, styles and attributes given on Tabs under list reach the list, before its own",
      about: "part list",
      fixture: tabs({ root: reach("list") }),
      assert: ({ at }) => reached(at(list)),
      status: "holds",
    },
    {
      id: "Tabs.members.tab",
      says: "classes, styles and attributes given on Tabs under tab reach every tab",
      about: "part tab",
      fixture: tabs({ root: reach("tab") }),
      assert: ({ all }) => {
        for (const each of all(tab)) reached(each);
      },
      status: "holds",
    },
    {
      id: "Tabs.members.tab-label",
      says: "classes, styles and attributes given on Tabs under tabLabel reach every tab's label",
      about: "part tabLabel",
      fixture: tabs({ root: reach("tabLabel") }),
      assert: ({ all }) => {
        for (const each of all({ of: "TabsTab", part: "label" })) reached(each);
      },
      status: "holds",
    },
    {
      id: "Tabs.members.tab-section",
      says: "classes, styles and attributes given on Tabs under tabSection reach every tab section",
      about: "part tabSection",
      fixture: tabs({ firstTab: { leftSection: "L" }, root: reach("tabSection") }),
      assert: ({ all }) => {
        const sections = all({ of: "TabsTab", part: "tabSection" });
        expect(sections.length, "the sections").toBe(1);
        for (const each of sections) reached(each);
      },
      status: "holds",
    },
    {
      id: "Tabs.members.panel",
      says: "classes, styles and attributes given on Tabs under panel reach every panel",
      about: "part panel",
      fixture: tabs({ root: reach("panel") }),
      assert: ({ all }) => {
        for (const each of all(panels)) reached(each);
      },
      status: "holds",
    },
    {
      id: "Tabs.members.tab-id",
      says: "attributes cannot move a tab's id, which its panel's aria-labelledby names",
      about: "export TabsTab",
      fixture: tabs({ firstTab: { attributes: { root: { id: "from-attributes" } } } }),
      assert: ({ at }) => {
        expect(at(tab).id, "the tab's id").toMatch(/-tab-a$/);
        expect(at(panels).getAttribute("aria-labelledby"), "aria-labelledby").toBe(at(tab).id);
      },
      status: "holds",
    },
    {
      id: "Tabs.members.panel-id",
      says: "attributes cannot move a panel's id, which its tab's aria-controls names",
      about: "export TabsPanel",
      fixture: tabs({ panels: { attributes: { root: { id: "from-attributes" } } } }),
      assert: ({ at }) => {
        expect(at(panels).id, "the panel's id").toMatch(/-panel-a$/);
        expect(at(tab).getAttribute("aria-controls"), "aria-controls").toBe(at(panels).id);
      },
      status: "holds",
    },
    {
      id: "Tabs.tab.left-section",
      says: 'a tab\'s leftSection is the tabSection part with data-position="left"',
      about: "prop leftSection",
      fixture: tabs({ firstTab: { leftSection: "L", rightSection: "R" } }),
      assert: ({ all }) => {
        const sections = all({ of: "TabsTab", part: "tabSection" });
        expect(dataOf(sections, "data-position"), "data-position").toEqual(["left", "right"]);
        expect(
          sections.map((section) => section.textContent),
          "the sections",
        ).toEqual(["L", "R"]);
      },
      status: "holds",
      decision: "Q175",
    },
    ...members.flatMap(memberEntries),
    (() => {
      let element: unknown;
      return {
        id: "Tabs.root.consumer-props",
        says: "Tabs puts class, a ref and an attribute it does not read on its root, and holds its children in order",
        about: "part root",
        fixture: given({
          root: {
            class: "spec-consumer",
            "data-given": "given",
            ref: (received: unknown) => (element = received),
          },
        }),
        assert: ({ root, at, all, classOf, container }) => {
          expect(root.classList.contains("spec-consumer"), "class").toBe(true);
          expect(root.classList.contains(classOf({ part: "root" })), "its stable class").toBe(true);
          expect([...container.querySelectorAll("[data-given]")], "data-given").toEqual([root]);
          expect(element, "the element ref receives").toBe(root);
          expect([...root.children], "its children").toEqual([at(list), ...all(panels)]);
        },
        status: "holds",
      } satisfies TabsEntry;
    })(),
    {
      id: "Tabs.root.id",
      says: "id lands on the root and begins the id of every tab and every panel",
      about: "prop id",
      fixture: given({ root: { id: "spec-tabs" } }),
      assert: ({ root, all }) => {
        expect(root.id, "the root").toBe("spec-tabs");
        const ids = [...all(tab), ...all(panels)].map((each) => each.id);
        expect(new Set(ids).size, "ids, each its own").toBe(6);
        expect(
          ids.filter((id) => !id.startsWith("spec-tabs-")),
          "ids that do not begin with it",
        ).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Tabs.style.forms",
      says: "style given an object puts it on the root, and given a list of functions calls each with the theme, a later result winning",
      about: "part root",
      fixture: given({ root: { style: { "scroll-margin-top": "1px" } } }),
      assert: ({ root, update }) => {
        expect(computed(root, "scroll-margin-top"), "an object").toBe("1px");
        update({
          style: [
            (theme: unknown) => ({ "scroll-margin-left": theme === undefined ? "9px" : "2px" }),
            () => ({ "scroll-margin-top": "3px" }),
          ],
        });
        expect(computed(root, "scroll-margin-left"), "the first function").toBe("2px");
        expect(computed(root, "scroll-margin-top"), "the later function").toBe("3px");
      },
      status: "holds",
    },
    {
      id: "Tabs.visibility.root",
      says: "the root is hidden by hiddenFrom at its breakpoint and above, by visibleFrom below it, and by lightHidden in the light scheme alone",
      about: "part root",
      fixture: inScheme("light", given({ root: { hiddenFrom: "md" } })),
      assert: async ({ root, update, atWidth }) => {
        await atWidth(breakpointMd, () => expect(hidden(root), "hiddenFrom at md").toBe(true));
        await atWidth(breakpointMd - 1, () =>
          expect(hidden(root), "hiddenFrom below md").toBe(false),
        );
        update({ hiddenFrom: undefined, visibleFrom: "md" });
        await atWidth(breakpointMd, () => expect(hidden(root), "visibleFrom at md").toBe(false));
        await atWidth(breakpointMd - 1, () =>
          expect(hidden(root), "visibleFrom below md").toBe(true),
        );
        update({ visibleFrom: undefined, lightHidden: true });
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: undefined, darkHidden: true });
        expect(hidden(root), "darkHidden").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Tabs.style-props.root",
      says: "each style prop sets its properties on the root, which take back their values when the prop is taken away",
      about: "part root",
      fixture: given({}),
      assert: (rendered) => expectStyleProps(rendered),
      status: "holds",
    },
    {
      id: "Tabs.mod.forms",
      says: "mod given a string writes that data attribute on the root, and given a record writes each key that has a value",
      about: "part root",
      fixture: given({ root: { mod: "test" } }),
      assert: ({ root, update }) => {
        expect(root.dataset.test, "a string").toBe("");
        update({ mod: { "data-a": "x", camelCase: "v", off: false } });
        const { a, camelCase, off } = root.dataset;
        expect({ a, camelCase, off }, "a record").toEqual({
          a: "x",
          camelCase: "v",
          off: undefined,
        });
      },
      status: "holds",
    },
    {
      id: "Tabs.theme.functions",
      says: "a theme's Tabs classes and styles given as functions reach the root and the members' parts",
      about: "every part",
      fixture: themed(given({}), {
        Tabs: {
          classes: () => ({ root: "theme-root", tab: "theme-tab" }),
          styles: () => ({
            root: { "scroll-margin-top": "1px" },
            panel: { "scroll-margin-top": "2px" },
          }),
        },
      }),
      assert: ({ root, all, at }) => {
        expect(root.classList.contains("theme-root"), "the root's class").toBe(true);
        expect(
          all(tab).filter((each) => !each.classList.contains("theme-tab")),
          "tabs without the class",
        ).toEqual([]);
        expect(computed(root, "scroll-margin-top"), "the root's style").toBe("1px");
        expect(computed(at(panels), "scroll-margin-top"), "a panel's style").toBe("2px");
      },
      status: "holds",
    },
    {
      id: "Tabs.unstyled.root",
      says: "unstyled drops the flex layout of the root, and the root keeps its stable class",
      about: "part root",
      fixture: given({ root: { unstyled: true } }),
      assert: ({ root, classOf }) => {
        expect(computed(root, "display"), "display").toBe("block");
        expect(root.classList.contains(classOf({ part: "root" })), "its stable class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Tabs.unstyled.members",
      says: "unstyled on Tabs drops the look of its list, its tabs and its panels too, and each keeps its stable class",
      about: "every part",
      decision: "Q465",
      fixture: given({ root: { unstyled: true } }),
      assert: ({ at, classOf, container, update }) => {
        expect(computed(at(list), "display"), "the list's display").toBe("block");
        const plain = document.createElement("button");
        const ofPlain = document.createElement("div");
        container.append(plain, ofPlain);
        const look = (element: HTMLElement, properties: readonly string[]) =>
          properties.map((property) => computed(element, property));
        const ofTab = ["padding-left", "background-color", "border-top-width", "font-size"];
        const ofPanel = ["color", "font-size", "line-height"];
        expect(look(at(tab), ofTab), "a tab, as a plain button").toEqual(look(plain, ofTab));
        expect(look(at(panels), ofPanel), "a panel, as a plain div").toEqual(
          look(ofPlain, ofPanel),
        );
        plain.remove();
        ofPlain.remove();
        for (const [member, address] of [
          ["TabsList", list],
          ["TabsTab", tab],
          ["TabsPanel", panels],
        ] as const) {
          const stable = classOf({ of: member, part: "root" });
          expect(at(address).classList.contains(stable), `${member}'s stable class`).toBe(true);
        }
        update({ unstyled: false });
        expect(computed(at(list), "display"), "unstyled={false}").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Tabs.value.blank",
      says: "a tab or a panel with a blank value, or with none, throws an error that names it",
      about: "every part",
      decision: "Q511",
      fixture: unbuilt("Tabs", {}),
      assert: (rendered) => {
        const { TabsTab, TabsPanel } = rendered.exports;
        for (const [name, member] of [
          ["Tabs.Tab", TabsTab],
          ["Tabs.Panel", TabsPanel],
        ] as const) {
          for (const value of ["", " ", undefined]) {
            expect(thrownBy(rendered, member, { value }), `${name} with ${String(value)}`).toBe(
              `Error: ${name} must be given a value that is not blank.`,
            );
          }
        }
      },
      status: "holds",
    },
    {
      id: "Tabs.statics.members",
      says: "Tabs carries TabsList, TabsTab and TabsPanel as Tabs.List, Tabs.Tab and Tabs.Panel",
      about: "export TabsList",
      fixture: given({}),
      assert: ({ exports }) => {
        const { List, Tab, Panel } = Object(exports.Tabs);
        expect([List, Tab, Panel], "the static members").toEqual([
          exports.TabsList,
          exports.TabsTab,
          exports.TabsPanel,
        ]);
      },
      status: "holds",
    },
    {
      id: "Tabs.axe.none",
      says: "Tabs with a selected tab, a disabled one and their panels breaks no WCAG A or AA rule",
      about: "every part",
      fixture: given({}, ["c"]),
      assert: async ({ axe }) => {
        expect(await axe(), "axe rules broken").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Tabs.value.uncontrolled",
      says: "defaultValue selects its tab and shows its panel alone, and a click on another tab selects that one and tells onChange its value",
      about: "prop defaultValue",
      fixture: given({ root: { defaultValue: "b", onChange } }),
      assert: async ({ all }) => {
        onChange.mockClear();
        expect(shownTabs(all), "at first").toEqual({ selected: [1], shown: [1] });
        all(tab)[2].click();
        await vi.waitFor(() =>
          expect(shownTabs(all), "after the click").toEqual({ selected: [2], shown: [2] }),
        );
        expect(
          onChange.mock.calls.map(([value]) => value),
          "onChange",
        ).toEqual(["c"]);
      },
      status: "holds",
    },
    {
      id: "Tabs.value.controlled",
      says: "value selects its tab, a click tells onChange and selects nothing itself, and a new value selects its tab",
      about: "prop onChange",
      fixture: given({ root: { value: "a", onChange } }),
      assert: async ({ all, update }) => {
        onChange.mockClear();
        all(tab)[1].click();
        await vi.waitFor(() =>
          expect(
            onChange.mock.calls.map(([value]) => value),
            "onChange",
          ).toEqual(["b"]),
        );
        expect(shownTabs(all), "after the click").toEqual({ selected: [0], shown: [0] });
        update({ value: "b" });
        expect(shownTabs(all), "after the new value").toEqual({ selected: [1], shown: [1] });
      },
      status: "holds",
    },
    {
      id: "Tabs.value.null",
      says: "value={null} selects no tab and shows no panel",
      about: "prop value",
      fixture: given({ root: { value: null } }),
      assert: ({ all }) => {
        expect(shownTabs(all), "with null").toEqual({ selected: [], shown: [] });
      },
      status: "holds",
    },
    {
      id: "Tabs.value.default-null",
      says: "defaultValue={null} selects no tab and shows no panel until one is chosen",
      about: "prop defaultValue",
      fixture: given({ root: { defaultValue: null } }),
      assert: async ({ all }) => {
        expect(shownTabs(all), "with null").toEqual({ selected: [], shown: [] });
        all(tab)[0].click();
        await vi.waitFor(() =>
          expect(shownTabs(all), "after a click").toEqual({ selected: [0], shown: [0] }),
        );
      },
      status: "holds",
    },
    {
      id: "Tabs.deactivation.press",
      says: "with allowTabDeactivation a click on the selected tab deselects it and tells onChange null, and without it the tab stays selected",
      about: "prop allowTabDeactivation",
      fixture: given({ root: { onChange } }),
      assert: async ({ all, update }) => {
        onChange.mockClear();
        all(tab)[0].click();
        await atRest();
        expect(shownTabs(all), "without it").toEqual({ selected: [0], shown: [0] });
        expect(onChange, "without it").not.toHaveBeenCalled();
        update({ allowTabDeactivation: true });
        all(tab)[0].click();
        await vi.waitFor(() =>
          expect(shownTabs(all), "with it").toEqual({ selected: [], shown: [] }),
        );
        expect(
          onChange.mock.calls.map(([value]) => value),
          "onChange",
        ).toEqual([null]);
      },
      status: "holds",
    },
    walked({
      id: "Tabs.keys.arrows",
      says: "ArrowRight and ArrowLeft move focus along a horizontal list, wrap at its ends, and select the tab they land on",
      about: "prop loop",
      steps: [
        ["ArrowRight", 1, 1],
        ["ArrowRight", 2, 2],
        ["ArrowRight", 0, 0],
        ["ArrowLeft", 2, 2],
        ["ArrowDown", 2, 2],
      ],
    }),
    walked({
      id: "Tabs.keys.no-loop",
      says: "with loop={false} the arrow keys stop at the ends of the list",
      about: "prop loop",
      root: { loop: false },
      steps: [
        ["ArrowLeft", 0, 0],
        ["ArrowRight", 1, 1],
        ["ArrowRight", 2, 2],
        ["ArrowRight", 2, 2],
      ],
    }),
    walked({
      id: "Tabs.keys.right-to-left",
      says: "in a right-to-left list ArrowLeft moves on and ArrowRight moves back",
      about: "prop orientation",
      rightToLeft: true,
      steps: [
        ["ArrowLeft", 1, 1],
        ["ArrowRight", 0, 0],
        ["ArrowRight", 2, 2],
      ],
    }),
    walked({
      id: "Tabs.keys.vertical",
      says: "ArrowDown and ArrowUp move along a vertical list and wrap at its ends, and ArrowRight does nothing",
      about: "prop orientation",
      root: { orientation: "vertical" },
      steps: [
        ["ArrowDown", 1, 1],
        ["ArrowUp", 0, 0],
        ["ArrowUp", 2, 2],
        ["ArrowDown", 0, 0],
        ["ArrowRight", 0, 0],
      ],
    }),
    walked({
      id: "Tabs.keys.vertical-no-loop",
      says: "with loop={false} ArrowUp and ArrowDown stop at the ends of a vertical list",
      about: "prop loop",
      root: { orientation: "vertical", loop: false },
      steps: [
        ["ArrowUp", 0, 0],
        ["ArrowDown", 1, 1],
        ["ArrowDown", 2, 2],
        ["ArrowDown", 2, 2],
      ],
    }),
    walked({
      id: "Tabs.keys.manual",
      says: "with activateTabWithKeyboard={false} the arrow keys, Home and End move focus and select nothing",
      about: "prop activateTabWithKeyboard",
      root: { activateTabWithKeyboard: false },
      steps: [
        ["ArrowRight", 1, 0],
        ["End", 2, 0],
        ["Home", 0, 0],
      ],
    }),
    walked({
      id: "Tabs.keys.over-disabled",
      says: "the arrow keys step over a disabled tab",
      about: "prop disabled",
      disabled: ["b"],
      steps: [
        ["ArrowRight", 2, 2],
        ["ArrowLeft", 0, 0],
      ],
    }),
    walked({
      id: "Tabs.keys.over-hidden",
      says: "the arrow keys step over a tab the page hides",
      about: "export TabsTab",
      members: { TabsTab: { display: "none" } },
      from: 1,
      root: { defaultValue: "b" },
      steps: [
        ["ArrowRight", 2, 2],
        ["ArrowRight", 1, 1],
      ],
    }),
    walked({
      id: "Tabs.keys.home-end",
      says: "Home and End move to and select the first and the last enabled tab",
      about: "prop disabled",
      disabled: ["c"],
      steps: [
        ["End", 1, 1],
        ["Home", 0, 0],
      ],
    }),
    walked({
      id: "Tabs.keys.home-end-again",
      says: "with allowTabDeactivation, Home or End on the tab it already holds leaves it selected",
      about: "prop allowTabDeactivation",
      root: { allowTabDeactivation: true },
      steps: [
        ["Home", 0, 0],
        ["End", 2, 2],
        ["End", 2, 2],
      ],
    }),
    walked({
      id: "Tabs.keys.none-selected",
      says: "with no tab selected, a key that leaves focus on its tab selects it",
      about: "prop activateTabWithKeyboard",
      root: { defaultValue: null, loop: false },
      steps: [
        ["ArrowDown", 0, null],
        ["Home", 0, 0],
      ],
    }),
    walked({
      id: "Tabs.keys.deselect-at-an-end",
      says: "with allowTabDeactivation and loop={false}, an arrow key at an end deselects the selected tab, and Home or End there selects it again",
      about: "prop allowTabDeactivation",
      root: { allowTabDeactivation: true, loop: false },
      steps: [
        ["ArrowLeft", 0, null],
        ["Home", 0, 0],
        ["End", 2, 2],
        ["ArrowRight", 2, null],
        ["ArrowRight", 2, 2],
      ],
    }),
    walked({
      id: "Tabs.keys.deselect-the-only-tab",
      says: "with allowTabDeactivation, an arrow key on the list's only enabled tab deselects it, though the list wraps",
      about: "prop allowTabDeactivation",
      root: { allowTabDeactivation: true },
      disabled: ["b", "c"],
      steps: [
        ["ArrowRight", 0, null],
        ["ArrowLeft", 0, 0],
        ["End", 0, 0],
      ],
    }),
    walked({
      id: "Tabs.keys.deselect-beside-a-hidden-tab",
      says: "a tab the page hides is no tab to move to, so an arrow key towards it alone deselects as at an end",
      about: "export TabsTab",
      root: { allowTabDeactivation: true, defaultValue: "b", loop: false },
      members: { TabsTab: { display: "none" } },
      from: 1,
      steps: [
        ["ArrowLeft", 1, null],
        ["Home", 1, 1],
      ],
    }),
    walked({
      id: "Tabs.keys.manual-at-an-end",
      says: "with activateTabWithKeyboard={false} a key that leaves focus on its tab selects and deselects nothing",
      about: "prop activateTabWithKeyboard",
      root: { activateTabWithKeyboard: false, allowTabDeactivation: true, loop: false },
      steps: [
        ["ArrowLeft", 0, 0],
        ["End", 2, 0],
        ["End", 2, 0],
      ],
    }),
    {
      id: "Tabs.keys.held-value",
      says: "while the app holds another value, each key that leaves focus on its tab asks onChange for that tab again",
      about: "prop value",
      fixture: given({ root: { value: "a", loop: false, onChange } }),
      assert: async ({ all }) => {
        onChange.mockClear();
        all(tab)[0].focus();
        for (const key of ["End", "End", "ArrowRight", "Home", "ArrowLeft"]) {
          pressed(key);
          await atRest();
        }
        expect(
          onChange.mock.calls.map(([value]) => value),
          "onChange",
        ).toEqual(["c", "c", "c"]);
        expect(shownTabs(all), "the app's value").toEqual({ selected: [0], shown: [0] });
      },
      status: "holds",
    },
    {
      id: "Tabs.keys.claimed",
      says: "a key the list handles is prevented, so the page does not scroll, and a key of the other axis is left to the page",
      about: "prop orientation",
      fixture: given({}),
      assert: ({ all }) => {
        all(tab)[0].focus();
        expect(["ArrowRight", "End", "Home", "ArrowDown"].map(pressed), "prevented").toEqual([
          true,
          true,
          true,
          false,
        ]);
      },
      status: "holds",
    },
    {
      id: "Tabs.tab-stop.selected",
      says: "the selected tab is the list's one tab stop",
      about: "prop value",
      fixture: given({ root: { defaultValue: "b" } }),
      assert: ({ all }) => {
        expect(stopsIn(all(tab)), "tab stops").toEqual([1]);
      },
      status: "holds",
    },
    {
      id: "Tabs.tab-stop.none-selected",
      says: "with no tab selected the first enabled tab is the list's one tab stop",
      about: "prop value",
      decision: "Q33",
      fixture: given({ root: { defaultValue: null } }, ["a"]),
      assert: ({ all }) => {
        expect(stopsIn(all(tab)), "tab stops").toEqual([1]);
      },
      status: "holds",
    },
    {
      id: "Tabs.keep-mounted.off",
      says: "keepMounted={false} keeps the content of the selected panel alone, and every panel's element stays",
      about: "prop keepMounted",
      fixture: given({ root: { keepMounted: false } }),
      assert: ({ all }) => {
        expect(
          all(panels).map((each) => each.textContent),
          "the panels' content",
        ).toEqual(["Panel A", "", ""]);
      },
      status: "holds",
    },
    {
      id: "Tabs.orientation.data",
      says: 'the root, the list, every tab and every panel carry data-orientation, "horizontal" unless told',
      about: "prop orientation",
      fixture: given({}),
      assert: ({ root, at, all, update }) => {
        const every = () =>
          new Set(dataOf([root, at(list), ...all(tab), ...all(panels)], "data-orientation"));
        expect([...every()], "unless told").toEqual(["horizontal"]);
        update({ orientation: "vertical" });
        expect([...every()], "vertical").toEqual(["vertical"]);
      },
      status: "holds",
    },
    {
      id: "Tabs.aria.no-panel",
      says: "a tab whose value has no panel carries no aria-controls",
      about: "export TabsTab",
      fixture: unbuilt("Tabs", { defaultValue: "a" }, [
        unbuilt("TabsList", { "aria-label": "Sections" }, [
          unbuilt("TabsTab", { value: "a" }, "A"),
          unbuilt("TabsTab", { value: "b" }, "B"),
        ]),
        unbuilt("TabsPanel", { value: "a" }, "Panel A"),
      ]),
      assert: ({ all, at }) => {
        expect(dataOf(all(tab), "aria-controls"), "aria-controls").toEqual([at(panels).id, null]);
      },
      status: "holds",
    },
    {
      id: "Tabs.aria.own-ids",
      says: "a tab and a panel given an id of their own keep it, and each names the other by it",
      about: "export TabsTab",
      fixture: given({ TabsTab: { id: "own-tab" }, TabsPanel: { id: "own-panel" } }),
      assert: async ({ at }) => {
        await vi.waitFor(() =>
          expect(at(tab).getAttribute("aria-controls"), "aria-controls").toBe("own-panel"),
        );
        expect(at(tab).id, "the tab's id").toBe("own-tab");
        expect(at(panels).id, "the panel's id").toBe("own-panel");
        expect(at(panels).getAttribute("aria-labelledby"), "aria-labelledby").toBe("own-tab");
      },
      status: "holds",
    },
    {
      id: "Tabs.list.grow-equal",
      says: "with grow the tabs fill the list in equal widths, whatever their labels",
      about: "prop grow",
      fixture: fixture("Box", { w: 600 }, [
        unbuilt("Tabs", { defaultValue: "a" }, [
          unbuilt("TabsList", { "aria-label": "Sections", grow: true }, [
            unbuilt("TabsTab", { value: "a" }, "A"),
            unbuilt("TabsTab", { value: "b" }, "A much longer label"),
          ]),
        ]),
      ]),
      assert: ({ all }) => {
        expect(
          all(tab).map((each) => Math.round(each.getBoundingClientRect().width)),
          "the tabs' widths",
        ).toEqual([300, 300]);
      },
      status: "holds",
    },
    {
      id: "Tabs.tab.right-section",
      says: 'a tab\'s rightSection is a tabSection part with data-position="right" after the label',
      about: "prop rightSection",
      fixture: given({ TabsTab: { leftSection: "L", rightSection: "R" } }),
      assert: ({ all, at }) => {
        const sections = all({ of: "TabsTab", part: "tabSection" });
        expect(dataOf(sections, "data-position"), "data-position").toEqual(["left", "right"]);
        expect(
          [...at(tab).children].map((each) => each.textContent),
          "the order in the tab",
        ).toEqual(["L", "Tab a", "R"]);
      },
      status: "holds",
    },
    {
      id: "Tabs.tab.events",
      says: "a tab calls onFocus, onKeyDown, onClick and onBlur, and still selects on the click",
      about: "export TabsTab",
      fixture: given({
        root: { defaultValue: "b" },
        TabsTab: Object.fromEntries(
          ["onFocus", "onKeyDown", "onClick", "onBlur"].map((name) => [
            name,
            ({ type }: Event) => heard(type),
          ]),
        ),
      }),
      assert: async ({ all }) => {
        heard.mockClear();
        const [first] = all(tab);
        first.focus();
        pressed("x");
        first.click();
        await vi.waitFor(() => expect(selectedIn(all(tab)), "selected").toEqual([0]));
        first.blur();
        expect(
          heard.mock.calls.map(([type]) => type),
          "handlers called",
        ).toEqual(["focus", "keydown", "click", "blur"]);
      },
      status: "holds",
    },
    {
      id: "Tabs.tab.prevented",
      says: "a tab's own onClick runs before the request, and one that prevents the default keeps the selection and calls no onChange",
      about: "export TabsTab",
      fixture: given({
        root: { defaultValue: "b", onChange },
        TabsTab: { onClick: (event: Event) => event.preventDefault() },
      }),
      assert: async ({ all }) => {
        onChange.mockClear();
        all(tab)[0].click();
        await atRest();
        expect(selectedIn(all(tab)), "selected").toEqual([1]);
        expect(onChange, "onChange").not.toHaveBeenCalled();
      },
      status: "holds",
    },
    {
      id: "Tabs.tab.active",
      says: "the selected tab alone has aria-selected true and data-active",
      about: "export TabsTab",
      fixture: given({ root: { defaultValue: "b" } }),
      assert: ({ all }) => {
        expect(dataOf(all(tab), "aria-selected"), "aria-selected").toEqual([
          "false",
          "true",
          "false",
        ]);
        expect(dataOf(all(tab), "data-active"), "data-active").toEqual([null, "", null]);
      },
      status: "holds",
      decision: "Q34",
    },
    {
      id: "Tabs.tab.disabled",
      says: "a disabled tab has the disabled attribute and data-disabled, and a click selects nothing",
      about: "prop disabled",
      fixture: given({}, ["b"]),
      assert: async ({ all }) => {
        const each = all(tab);
        expect(dataOf(each, "disabled"), "disabled").toEqual([null, "", null]);
        expect(dataOf(each, "data-disabled"), "data-disabled").toEqual([null, "", null]);
        each[1].click();
        await atRest();
        expect(selectedIn(each), "selected").toEqual([0]);
      },
      status: "holds",
    },
    {
      id: "Tabs.tab.tab-index",
      says: "a tab's own tabindex wins over the tab stop the list gives it",
      about: "prop tabIndex",
      fixture: given({ TabsTab: { tabindex: -1 } }),
      assert: ({ all, update }) => {
        expect(dataOf(all(tab), "tabindex"), "the selected tab's own -1").toEqual([
          "-1",
          "-1",
          "-1",
        ]);
        update({ defaultValue: "a", orientation: "vertical" });
        expect(all(tab)[0].getAttribute("tabindex"), "after an update").toBe("-1");
      },
      status: "holds",
    },
    {
      id: "Tabs.panel.hidden",
      says: "a panel that is not selected has no box and is out of the accessibility tree, one given a display included",
      about: "export TabsPanel",
      fixture: given({ root: { defaultValue: "b" }, TabsPanel: { display: "grid" } }),
      assert: ({ all }) => {
        expect(
          all(panels).map((each) => each.checkVisibility()),
          "panels shown",
        ).toEqual([false, true, false]);
      },
      status: "holds",
    },
    {
      id: "Tabs.panel.keep-mounted",
      says: "keepMounted on one panel keeps its content under Tabs that keep none, and keepMounted={false} on it leaves it to Tabs",
      about: "export TabsPanel",
      fixture: fixture("Box", {}, [
        given({
          root: { defaultValue: "b", keepMounted: false },
          TabsPanel: { keepMounted: true },
        }),
        given({ root: { defaultValue: "b" }, TabsPanel: { keepMounted: false } }),
      ]),
      assert: ({ all }) => {
        expect(
          all(panels).map((each) => each.textContent),
          "the panels' content",
        ).toEqual(["Panel A", "Panel B", "", "Panel A", "Panel B", "Panel C"]);
      },
      status: "holds",
    },
  ],
};
