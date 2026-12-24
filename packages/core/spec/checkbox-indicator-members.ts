import { expect } from "vite-plus/test";
import { checkedIcon, dashOrTick, sizes } from "#/spec/checkbox-readings.ts";
import { computed, paletteNames, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { Props, Rendered } from "#/spec/format.ts";
import { layoutStatuses, settled } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const { olive, salmon } = testColours;

const indicator = (props: Props = {}) => unbuilt("CheckboxIndicator", props);

const ticked = (props: Props = {}) => indicator({ checked: true, ...props });

const inCard = (card: Props, props: Props = {}) =>
  unbuilt("CheckboxCard", { "aria-label": "Tokyo", ...card }, [
    unbuilt("CheckboxIndicator", props),
  ]);

const marksOf = (root: Element) => [root.hasAttribute("data-checked"), dashOrTick(root)];

const indicatorIn = ({ at }: Pick<Rendered, "at">) => at({ of: "CheckboxIndicator", part: "root" });

type Body = Omit<MemberEntry, "id" | "about" | "status">;

const entry = (name: string, body: Body): MemberEntry => ({
  about: "every part",
  status: "holds",
  id: `Checkbox.indicator.${name}`,
  ...body,
  says: `Checkbox.Indicator: ${body.says}`,
});

const suite = memberSuite({
  component: "CheckboxIndicator",
  id: (area) => `Checkbox.indicator.${area.replace(".", "-")}`,
  reference: {
    props: [],
    parts: ["root", "icon"],
    variables: ["--checkbox-indicator-size"],
    exports: [],
    polymorphic: false,
  },
  fixture: indicator,
  statuses: { ...layoutStatuses, "static classes": "holds" },
}).filter(({ id }) => id !== "Checkbox.indicator.variant-data");

const stateEntries: readonly MemberEntry[] = [
  entry("checked-data", {
    says: "checked writes data-checked and shows the tick, and false neither",
    fixture: ticked(),
    assert: ({ root, update }) => {
      expect(marksOf(root), "true").toEqual([true, "tick"]);
      update({ checked: false });
      expect(marksOf(root), "false").toEqual([false, "nothing"]);
    },
  }),
  entry("indeterminate-data", {
    says: "indeterminate writes data-checked and shows the dash, beside checked={false} too",
    fixture: indicator({ indeterminate: true }),
    assert: ({ root, update }) => {
      expect(marksOf(root), "alone").toEqual([true, "dash"]);
      update({ checked: false });
      expect(marksOf(root), "beside checked={false}").toEqual([true, "dash"]);
    },
  }),
  entry("card-state", {
    says: "in a Checkbox.Card it shows the tick when the card is checked, the dash when it is partly checked, and nothing otherwise",
    fixture: inCard({ checked: true }),
    assert: ({ at, update }) => {
      const marks = () => marksOf(indicatorIn({ at }));
      expect(marks(), "checked").toEqual([true, "tick"]);
      update({ indeterminate: true });
      expect(marks(), "partly checked").toEqual([true, "dash"]);
      update({ checked: false, indeterminate: false });
      expect(marks(), "neither").toEqual([false, "nothing"]);
    },
  }),
  entry("card-over", {
    says: "given checked or indeterminate it reads the card's checked no more, and takes the card's dash only while its own indeterminate is not given",
    fixture: inCard({ checked: true }, { checked: false }),
    assert: ({ at, update }) => {
      const marks = () => marksOf(indicatorIn({ at }));
      expect(marks(), "checked={false}").toEqual([false, "nothing"]);
      update({ checked: undefined, indeterminate: false }, 1);
      expect(marks(), "indeterminate={false}").toEqual([false, "nothing"]);
      update({ checked: true, indeterminate: undefined }, 1);
      update({ indeterminate: true });
      expect(marks(), "the card's dash").toEqual([true, "dash"]);
      update({ indeterminate: false }, 1);
      expect(marks(), "its own tick").toEqual([true, "tick"]);
    },
  }),
  entry("disabled-data", {
    says: "disabled writes data-disabled and fades it as a disabled Checkbox does",
    fixture: ticked(),
    assert: ({ root, update }) => {
      const marks = () => [root.hasAttribute("data-disabled"), settled(root, "opacity")];
      expect(marks(), "enabled").toEqual([false, "1"]);
      update({ disabled: true });
      expect(marks(), "disabled").toEqual([true, "0.5"]);
    },
  }),
  entry("icon-default", {
    says: "it shows a tick when checked and a dash when partly checked",
    fixture: ticked(),
    assert: ({ root, update }) => {
      expect(dashOrTick(root), "checked").toBe("tick");
      update({ indeterminate: true });
      expect(dashOrTick(root), "partly checked").toBe("dash");
    },
  }),
  entry("icon-given", {
    says: "icon is a component that is given indeterminate, and what it returns shows in place of the tick",
    fixture: ticked({ icon: checkedIcon }),
    assert: ({ root, update }) => {
      const custom = () => root.querySelector("[data-custom]")?.getAttribute("data-custom");
      expect(custom(), "checked").toBe("tick");
      expect(root.querySelectorAll("svg").length, "one icon").toBe(1);
      update({ indeterminate: true });
      expect(custom(), "partly checked").toBe("dash");
    },
  }),
];

const coloursOf = ({ root, at }: Pick<Rendered, "root" | "at">, icon = { part: "icon" }) => ({
  ground: settled(root, "background-color"),
  line: settled(root, "border-top-color"),
  icon: settled(at(icon), "color"),
});

const lookEntries: readonly MemberEntry[] = [
  entry("variant-data", {
    says: "variant writes data-variant on the root, filled unless given, and one it does not list is drawn and written as filled",
    fixture: ticked(),
    assert: ({ root, update }) => {
      const marks = () => [root.getAttribute("data-variant"), settled(root, "background-color")];
      const filled = marks();
      expect(filled[0], "unset").toBe("filled");
      update({ variant: "light" });
      expect(root.getAttribute("data-variant"), "light").toBe("light");
      update({ variant: "unknown" });
      expect(marks(), "not listed").toEqual(filled);
    },
    decision: "Q432",
  }),
  entry("size-scale", {
    says: "each size from xs to xl makes it a square of 14, 16, 20, 24 or 30 pixels, sm unless given, and a number or a length one of that size",
    fixture: indicator(),
    assert: ({ root, update }) => {
      const sides = () => [computed(root, "width"), computed(root, "height")];
      expect(sides(), "no size").toEqual([sizes.sm, sizes.sm]);
      for (const [size, side] of [...Object.entries(sizes), [40, "40px"], ["2.5rem", "40px"]]) {
        update({ size });
        expect(sides(), String(size)).toEqual([side, side]);
      }
    },
  }),
  entry("radius-scale", {
    says: "radius rounds it by a step of the scale or a length, and with none it has the md step's corners",
    fixture: indicator(),
    assert: ({ root, update }) => {
      const corner = () => computed(root, "border-top-left-radius");
      expect(corner(), "no radius").toBe(radiusLengths.md);
      for (const [radius, length] of Object.entries(radiusLengths)) {
        update({ radius });
        expect(corner(), radius).toBe(length);
      }
      update({ radius: 5 });
      expect(corner(), "a number").toBe("5px");
    },
  }),
  entry("variant-colors", {
    says: "checked, it has the ground, the line and the icon of a ticked Checkbox in each variant",
    fixture: ticked({ color: "teal" }),
    assert: (rendered) => {
      for (const variant of ["filled", "outline", "light"]) {
        rendered.update({ variant });
        const shown = rendered.beside(
          unbuilt("Checkbox", { "aria-label": "Agree", checked: true, color: "teal", variant }),
        );
        const input = document.querySelector('input[type="checkbox"]') as HTMLElement;
        const icon = input.parentElement?.querySelector("svg")?.parentElement as HTMLElement;
        expect(coloursOf(rendered), variant).toEqual({
          ground: settled(input, "background-color"),
          line: settled(input, "border-top-color"),
          icon: settled(icon, "color"),
        });
        shown.unmount();
      }
    },
  }),
  entry("color-given", {
    says: "color paints it in a palette, a shade or a CSS colour, and with none it takes the primary palette",
    fixture: ticked(),
    assert: ({ root, update }) => {
      const ground = () => settled(root, "background-color");
      const unset = ground();
      update({ color: "primary" });
      expect(ground(), "the primary palette").toBe(unset);
      const painted = paletteNames.map((color) => {
        update({ color });
        return ground();
      });
      expect(new Set(painted).size, "palettes").toBe(paletteNames.length);
      update({ color: "red.8" });
      expect(painted, "a shade").not.toContain(ground());
      update({ color: olive });
      expect(ground(), "a CSS colour").toBe(olive);
    },
  }),
  entry("icon-color-given", {
    says: "iconColor paints the icon, over the variant's own colour",
    fixture: ticked({ iconColor: salmon }),
    assert: (rendered) => {
      for (const variant of ["filled", "light", "outline"]) {
        rendered.update({ variant });
        expect(coloursOf(rendered).icon, variant).toBe(salmon);
      }
    },
  }),
  entry("auto-contrast-given", {
    says: "autoContrast is on unless false is given: the icon on yellow has the colour with contrast, and with false the theme's white",
    fixture: ticked({ color: "yellow" }),
    assert: (rendered) => {
      const unset = coloursOf(rendered).icon;
      rendered.update({ autoContrast: false });
      expect(coloursOf(rendered).icon, "false").not.toBe(unset);
      rendered.update({ autoContrast: true });
      expect(coloursOf(rendered).icon, "true").toBe(unset);
    },
  }),
  entry("accessibility-axe", {
    says: "it has no role and no accessibility violation in any state",
    fixture: indicator(),
    assert: async ({ root, axe, update }) => {
      expect(root.hasAttribute("role"), "role").toBe(false);
      for (const state of [{}, { checked: true }, { indeterminate: true }, { disabled: true }]) {
        update(state);
        expect(await axe(), JSON.stringify(state)).toEqual([]);
      }
    },
  }),
];

export const indicatorEntries: readonly MemberEntry[] = [...suite, ...stateEntries, ...lookEntries];
