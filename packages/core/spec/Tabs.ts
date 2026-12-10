import { expect } from "vite-plus/test";
import { computed, tabs } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: [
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
  parts: ["tabSection", "list", "tab", "tabLabel", "panel"],
  variables: ["--tabs-color", "--tabs-radius", "--tabs-text-color", "--tabs-justify"],
  exports: ["TabsTab", "TabsPanel"],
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

export const tabsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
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
    {
      says: 'variant="pills" puts data-variant="pills" on the root, the list and every tab',
      about: "prop variant",
      fixture: tabs({ root: { variant: "pills" } }),
      assert: ({ root, at, all }) => {
        expect(
          dataOf([at(list), ...all(tab)], "data-variant"),
          "the list's and tabs' data-variant",
        ).toEqual(["pills", "pills", "pills"]);
        expect(root.getAttribute("data-variant"), "the root's data-variant").toBe("pills");
      },
      status: "holds",
    },
    {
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
      says: "autoContrast={false} makes --tabs-text-color white, and with autoContrast on it follows the colour",
      about: "prop autoContrast",
      fixture: tabs({ root: { color: "#123456", autoContrast: false } }),
      assert: ({ root, update }) => {
        expect(computed(root, "--tabs-text-color"), "--tabs-text-color").toBe("white");
        update({ autoContrast: undefined });
        expect(computed(root, "--tabs-text-color"), "--tabs-text-color with autoContrast").toMatch(
          /#123456/,
        );
      },
      status: "holds",
    },
    {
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
      says: "radius sets --tabs-radius on the root: a key is its step and a number of pixels is rem",
      about: "prop radius",
      fixture: tabs({ root: { radius: 8 } }),
      assert: ({ root, update }) => {
        expect(computed(root, "--tabs-radius"), "--tabs-radius").toBe("0.5rem");
        update({ radius: "xs" });
        expect(computed(root, "--tabs-radius"), "--tabs-radius from a key").not.toBe("0.5rem");
      },
      status: "holds",
    },
    {
      says: "with no radius, --tabs-radius is unset, so the theme's default radius applies",
      about: "variable --tabs-radius",
      fixture: tabs(),
      assert: ({ root }) => {
        expect(computed(root, "--tabs-radius"), "--tabs-radius").toBe("");
      },
      status: "holds",
    },
    {
      says: "Tabs.List grow puts data-grow on the list",
      about: "prop grow",
      fixture: tabs({ list: { grow: true } }),
      assert: ({ at }) => {
        expect(at(list).getAttribute("data-grow"), "data-grow").toBe("");
      },
      status: "holds",
    },
    {
      says: "Tabs.List justify sets --tabs-justify on the list",
      about: "prop justify",
      fixture: tabs({ list: { justify: "center" } }),
      assert: ({ at }) => {
        expect(computed(at(list), "--tabs-justify"), "--tabs-justify").toBe("center");
      },
      status: "holds",
    },
    {
      says: "with no justify, --tabs-justify is unset, so the tabs start the list",
      about: "variable --tabs-justify",
      fixture: tabs(),
      assert: ({ at }) => {
        expect(computed(at(list), "--tabs-justify"), "--tabs-justify").toBe("");
      },
      status: "holds",
    },
    {
      says: "classes, styles and attributes given on Tabs under list reach the list, before its own",
      about: "part list",
      fixture: tabs({ root: reach("list") }),
      assert: ({ at }) => reached(at(list)),
      status: "holds",
    },
    {
      says: "classes, styles and attributes given on Tabs under tab reach every tab",
      about: "part tab",
      fixture: tabs({ root: reach("tab") }),
      assert: ({ all }) => {
        for (const each of all(tab)) reached(each);
      },
      status: "holds",
    },
    {
      says: "classes, styles and attributes given on Tabs under tabLabel reach every tab's label",
      about: "part tabLabel",
      fixture: tabs({ root: reach("tabLabel") }),
      assert: ({ all }) => {
        for (const each of all({ of: "TabsTab", part: "label" })) reached(each);
      },
      status: "holds",
    },
    {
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
      says: "classes, styles and attributes given on Tabs under panel reach every panel",
      about: "part panel",
      fixture: tabs({ root: reach("panel") }),
      assert: ({ all }) => {
        for (const each of all(panels)) reached(each);
      },
      status: "holds",
    },
    {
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
      says: 'a tab\'s leftSection is the tabSection part with data-position="left"',
      about: "part tabSection",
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
  ],
};
