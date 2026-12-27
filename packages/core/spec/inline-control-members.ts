import { expect } from "vite-plus/test";
import { entryOf, sizes } from "#/spec/inline-control-readings.ts";
import { computed, paletteNames, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { ComponentName, Fixture, FunctionEntry, Props, Rendered } from "#/spec/format.ts";
import { settled } from "#/spec/shared.ts";
import type { MemberEntry } from "#/spec/system-props.ts";

type InlineControlEntry = FunctionEntry<{
  readonly props: readonly ["color", "disabled", "size", "wrapperProps"];
  readonly parts: readonly [];
  readonly variables: readonly [];
  readonly exports: readonly [];
}>;

type InlineControl = {
  readonly component: ComponentName;
  readonly control: (props?: Props) => Fixture;
  readonly inputOf: (root: Element) => HTMLInputElement;
  readonly markedControl: string;
  readonly paintedOf?: (root: Element) => HTMLElement;
};

const { olive, salmon } = testColours;

export function inlineControlEntries({
  component,
  control,
  inputOf,
  markedControl,
  paintedOf = inputOf,
}: InlineControl): readonly InlineControlEntry[] {
  const marked = (props: Props = {}) => control({ checked: true, ...props });
  return [
    {
      id: `${component}.disabled.input`,
      says: "disabled disables the input",
      about: "prop disabled",
      status: "holds",
      fixture: control({ disabled: true }),
      assert: ({ root, update }) => {
        expect(inputOf(root).disabled, "true").toBe(true);
        update({ disabled: false });
        expect(inputOf(root).disabled, "false").toBe(false);
      },
    },
    {
      id: `${component}.wrapper-props.root`,
      says: "wrapperProps go on the root, over the attributes it has, with their class and style beside its own, and rootRef receives the root",
      about: "prop wrapperProps",
      status: "holds",
      fixture: (() => {
        const given: { root?: Element } = {};
        return control({
          rootRef: (element: Element) => {
            given.root = element;
            element.setAttribute("data-referred", "");
          },
          attributes: { root: { title: "under" } },
          wrapperProps: { title: "over", class: "given", style: { color: salmon } },
        });
      })(),
      assert: ({ root, classOf }) => {
        expect(root.title, "title").toBe("over");
        expect(root.classList.contains("given"), "class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(computed(root, "color"), "style").toBe(salmon);
        expect(root.hasAttribute("data-referred"), "rootRef").toBe(true);
      },
    },
    {
      id: `${component}.inert.both`,
      says: "inert goes on the root and on the input",
      about: "every part",
      status: "holds",
      fixture: control({ inert: true }),
      assert: ({ root }) => {
        expect([root.hasAttribute("inert"), inputOf(root).hasAttribute("inert")]).toEqual([
          true,
          true,
        ]);
      },
    },
    {
      id: `${component}.size.target`,
      says: "the area that takes a press is at least 24 by 24 pixels at every size",
      about: "prop size",
      status: "holds",
      fixture: control({ m: 40 }),
      assert: ({ root, update }) => {
        for (const size of Object.keys(sizes)) {
          update({ size });
          const box = inputOf(root).getBoundingClientRect();
          const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
          const reach = 11.5;
          for (const [dx, dy] of [
            [reach, 0],
            [-reach, 0],
            [0, reach],
            [0, -reach],
          ]) {
            expect(document.elementFromPoint(x + dx, y + dy), `${size} at ${dx}, ${dy}`).toBe(
              inputOf(root),
            );
          }
        }
      },
      decision: "Q81",
    },
    {
      id: `${component}.color.palettes`,
      says: `each palette gives ${markedControl} a colour of its own`,
      about: "prop color",
      status: "holds",
      fixture: marked(),
      assert: ({ root, update }) => {
        const painted = paletteNames.map((color) => {
          update({ color });
          return settled(paintedOf(root), "background-color");
        });
        expect(new Set(painted).size, "colours").toBe(paletteNames.length);
      },
    },
    {
      id: `${component}.color.value`,
      says: `color paints ${markedControl} in a CSS colour or a palette's shade`,
      about: "prop color",
      status: "holds",
      fixture: marked({ color: olive }),
      assert: ({ root, update }) => {
        const ground = () => settled(paintedOf(root), "background-color");
        expect(ground(), "a CSS colour").toBe(olive);
        update({ color: "red.8" });
        const shade = ground();
        expect(shade, "a shade").not.toBe(olive);
        update({ color: "red" });
        expect(ground(), "the palette's own").not.toBe(shade);
      },
    },
    {
      id: `${component}.color.primary`,
      says: `with no color ${markedControl} is painted in the theme's primary colour`,
      about: "prop color",
      status: "holds",
      fixture: { ...marked(), provider: { unbuilt: { theme: { primaryColor: "teal" } } } },
      assert: ({ root, update }) => {
        const ground = () => settled(paintedOf(root), "background-color");
        const unset = ground();
        update({ color: "teal" });
        expect(ground(), "the primary palette").toBe(unset);
        update({ color: "red" });
        expect(ground(), "another").not.toBe(unset);
      },
    },
  ];
}

type InlineVariantEntry = FunctionEntry<{
  readonly props: readonly ["autoContrast", "iconColor", "variant"];
  readonly parts: readonly [];
  readonly variables: readonly [];
  readonly exports: readonly [];
}>;

export function inlineVariantEntries({
  component,
  control,
  inputOf,
}: Omit<InlineControl, "markedControl" | "paintedOf">): readonly InlineVariantEntry[] {
  const marked = (props: Props = {}) => control({ checked: true, ...props });
  return [
    {
      id: `${component}.variant.data`,
      says: "variant writes data-variant on the root, filled unless given, and one the component does not list is drawn and written as filled",
      about: "prop variant",
      status: "holds",
      fixture: marked(),
      assert: ({ root, update }) => {
        const marks = () => [
          root.getAttribute("data-variant"),
          settled(inputOf(root), "background-color"),
        ];
        const filled = marks();
        expect(filled[0], "unset").toBe("filled");
        update({ variant: "outline" });
        expect(root.getAttribute("data-variant"), "outline").toBe("outline");
        update({ variant: "unknown" });
        expect(marks(), "not listed").toEqual(filled);
      },
      decision: "Q432",
    },
    {
      id: `${component}.icon-color.given`,
      says: "iconColor paints the icon in a palette, a shade or a CSS colour, over the variant's own, through the variable of the icon's colour",
      about: "prop iconColor",
      status: "holds",
      fixture: marked({ iconColor: salmon }),
      assert: ({ root, at, update }) => {
        const icon = () => settled(at({ part: "icon" }), "color");
        for (const variant of ["filled", "light", "outline"]) {
          update({ variant });
          expect(icon(), variant).toBe(salmon);
        }
        update({ iconColor: "red.8" });
        const shade = icon();
        expect(shade, "a shade").not.toBe(salmon);
        expect(settled(inputOf(root), "background-color"), "the control").not.toBe(shade);
        update({ iconColor: "red" });
        expect([shade, salmon], "a palette").not.toContain(icon());
        update({
          iconColor: undefined,
          vars: () => ({ root: { [`--${component.toLowerCase()}-icon-color`]: salmon } }),
        });
        expect(icon(), "the variable").toBe(salmon);
      },
    },
    {
      id: `${component}.auto-contrast.given`,
      says: "autoContrast is on unless false is given: the icon on yellow has the colour with contrast, and with false the theme's white",
      about: "prop autoContrast",
      status: "holds",
      fixture: marked({ color: "yellow" }),
      assert: ({ at, update }) => {
        const icon = () => settled(at({ part: "icon" }), "color");
        const unset = icon();
        update({ autoContrast: false });
        expect(icon(), "false").not.toBe(unset);
        update({ autoContrast: true });
        expect(icon(), "true").toBe(unset);
      },
      decision: "Q79",
    },
  ];
}

const coloursOf = ({ root, at }: Pick<Rendered, "root" | "at">, icon = { part: "icon" }) => ({
  ground: settled(root, "background-color"),
  line: settled(root, "border-top-color"),
  icon: settled(at(icon), "color"),
});

export function inlineIndicatorEntries({
  component,
  indicator,
}: {
  readonly component: "Checkbox" | "Radio";
  readonly indicator: (props?: Props) => Fixture;
}): readonly MemberEntry[] {
  const entry = entryOf(component, "Indicator");
  const marked = (props: Props = {}) => indicator({ checked: true, ...props });
  return [
    entry("variant-data", {
      says: "variant writes data-variant on the root, filled unless given, and one it does not list is drawn and written as filled",
      fixture: marked(),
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
    entry("variant-colors", {
      says: `checked, it has the ground, the line and the icon of a checked ${component} in each variant`,
      fixture: marked({ color: "teal" }),
      assert: (rendered) => {
        for (const variant of ["filled", "outline", "light"]) {
          rendered.update({ variant });
          const shown = rendered.beside(
            unbuilt(component, { "aria-label": "Agree", checked: true, color: "teal", variant }),
          );
          const input = document.querySelector("input") as HTMLElement;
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
      fixture: marked(),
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
      fixture: marked({ iconColor: salmon }),
      assert: (rendered) => {
        for (const variant of ["filled", "light", "outline"]) {
          rendered.update({ variant });
          expect(coloursOf(rendered).icon, variant).toBe(salmon);
        }
      },
    }),
    entry("auto-contrast-given", {
      says: "autoContrast is on unless false is given: the icon on yellow has the colour with contrast, and with false the theme's white",
      fixture: marked({ color: "yellow" }),
      assert: (rendered) => {
        const unset = coloursOf(rendered).icon;
        rendered.update({ autoContrast: false });
        expect(coloursOf(rendered).icon, "false").not.toBe(unset);
        rendered.update({ autoContrast: true });
        expect(coloursOf(rendered).icon, "true").toBe(unset);
      },
    }),
    entry("disabled-data", {
      says: `disabled writes data-disabled and fades it as a disabled ${component} does`,
      fixture: marked(),
      assert: ({ root, update }) => {
        const marks = () => [root.hasAttribute("data-disabled"), settled(root, "opacity")];
        expect(marks(), "enabled").toEqual([false, "1"]);
        update({ disabled: true });
        expect(marks(), "disabled").toEqual([true, "0.5"]);
      },
    }),
  ];
}
