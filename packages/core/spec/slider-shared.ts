import { expect } from "vite-plus/test";
import {
  computed,
  painted,
  radiusLengths,
  systemColor,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { FunctionEntry, Props, Reference, Rendered } from "#/spec/format.ts";
import { backgroundOf, part, thumbOf } from "#/spec/slider-acts.ts";

export const sliderReference = {
  props: [
    "autoContrast",
    "color",
    "disabled",
    "inverted",
    "labelAlwaysOn",
    "labelTransitionProps",
    "radius",
    "showLabelOnHover",
    "size",
    "thumbSize",
    "variant",
  ],
  parts: [
    "root",
    "label",
    "thumb",
    "trackContainer",
    "track",
    "bar",
    "markWrapper",
    "mark",
    "markLabel",
  ],
  variables: [
    "--slider-size",
    "--slider-color",
    "--slider-contrast-color",
    "--slider-radius",
    "--slider-thumb-size",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const holds = { status: "holds" } as const;

type Entry = FunctionEntry<typeof sliderReference>;

type VariableCase = readonly [
  variable: (typeof sliderReference)["variables"][number],
  says: string,
  given: string,
  read: (rendered: Pick<Rendered, "at">) => string,
];

const variableCases: readonly VariableCase[] = [
  [
    "--slider-size",
    "thickness of the track",
    "18px",
    ({ at }) => computed(at(part("track")), "height"),
  ],
  [
    "--slider-thumb-size",
    "thickness of the thumb",
    "22px",
    (rendered) => computed(thumbOf(rendered), "height"),
  ],
  [
    "--slider-radius",
    "corners of the bar",
    "3px",
    ({ at }) => computed(at(part("bar")), "border-top-left-radius"),
  ],
  [
    "--slider-color",
    "colour of the bar",
    testColours.salmon,
    ({ at }) => backgroundOf(at(part("bar"))),
  ],
  [
    "--slider-contrast-color",
    "colour of the light part of the thumb",
    testColours.salmon,
    (rendered) => backgroundOf(thumbOf(rendered), "::before"),
  ],
];

type Drawn = { readonly thumbs: 1 | 2; readonly start: number | readonly [number, number] };

export function sliderEntries(
  component: "Slider" | "RangeSlider",
  { thumbs, start }: Drawn,
): readonly Entry[] {
  const slider = (props: Props = {}) => unbuilt(component, { thumbLabel: "Volume", ...props });
  return [
    {
      id: `${component}.inverted.forced-colors`,
      says: "with forced colours the filled side of the track takes the system's colour for what is selected, on the other side of the thumb when inverted, and a mark the colour that shows on its side",
      about: "prop inverted",
      fixture: slider({ defaultValue: start, marks: [{ value: 20 }] }),
      media: { forcedColors: true },
      assert: ({ at, update }) => {
        const fills = () => ({
          bar: getComputedStyle(at(part("bar"))).backgroundColor,
          track: getComputedStyle(at(part("track")), "::before").backgroundColor,
          mark: getComputedStyle(at(part("mark"))).backgroundColor,
        });
        const filled = systemColor("Highlight");
        const rest = systemColor("Canvas");
        expect(fills(), "before the thumb").toEqual({
          bar: filled,
          track: rest,
          mark: systemColor("HighlightText"),
        });
        update({ inverted: true });
        expect(fills(), "after the thumb").toEqual({
          bar: rest,
          track: filled,
          mark: systemColor("CanvasText"),
        });
      },
      ...holds,
    },
    {
      ...holds,
      id: `${component}.look.colours`,
      says: "color is the colour of the bar and the ring of the thumb, and inverted swaps the bar and the track",
      about: "prop color",
      fixture: slider({ color: "salmon" }),
      assert: ({ at, container, update }) => {
        const of = (name: string, pseudo?: string) =>
          getComputedStyle(at(part(name)), pseudo).backgroundColor;
        const track = of("track", "::before");
        const salmon = painted(container, testColours.salmon);
        expect([of("bar"), of("thumb")], "color").toEqual([salmon, salmon]);
        update({ inverted: true });
        expect([of("bar"), of("track", "::before")], "inverted").toEqual([track, salmon]);
      },
    },
    {
      ...holds,
      id: `${component}.look.variants`,
      says: "each variant draws another thumb: light in a ring of the colour, the colour in a light ring, and white with no ring",
      about: "prop variant",
      fixture: slider({ color: "salmon", autoContrast: false }),
      assert: ({ at, update }) => {
        const drawn = () => {
          const thumb = at(part("thumb"));
          return [undefined, "::before"].map(
            (pseudo) => getComputedStyle(thumb, pseudo).backgroundColor,
          );
        };
        const white = "rgb(255, 255, 255)";
        expect(drawn(), "default").toEqual([testColours.salmon, white]);
        update({ variant: "filled" });
        expect(drawn(), "filled").toEqual([white, testColours.salmon]);
        update({ variant: "white" });
        expect(drawn(), "white").toEqual(["rgba(0, 0, 0, 0)", white]);
      },
    },
    {
      ...holds,
      id: `${component}.look.contrast`,
      says: "the light part of the thumb is black on a light color, and the theme's white with autoContrast off",
      about: "prop autoContrast",
      fixture: slider({ color: "yellow" }),
      assert: ({ at, update }) => {
        const pill = () => getComputedStyle(at(part("thumb")), "::before").backgroundColor;
        const clear = pill();
        update({ autoContrast: false });
        expect(pill(), "off").toBe("rgb(255, 255, 255)");
        expect(clear, "on").not.toBe(pill());
      },
    },
    {
      ...holds,
      id: `${component}.look.sizes`,
      says: "size is the thickness of the track and the thumb",
      about: "prop size",
      fixture: slider(),
      assert: ({ at, update }) => {
        const thick = () => ["track", "thumb"].map((name) => computed(at(part(name)), "height"));
        expect(thick(), "no size").toEqual(["20px", "20px"]);
        const sizes = {
          xs: "12px",
          sm: "16px",
          md: "20px",
          lg: "24px",
          xl: "28px",
          30: "30px",
          "2rem": "32px",
        };
        for (const [size, length] of Object.entries(sizes)) {
          update({ size: size === "30" ? 30 : size });
          expect(thick(), size).toEqual([length, length]);
        }
      },
    },
    {
      ...holds,
      id: `${component}.look.thumb-size`,
      says: "thumbSize is the thickness of the thumb alone, which is 1.4 times as long",
      about: "prop thumbSize",
      fixture: slider({ size: "xs", thumbSize: 25 }),
      assert: ({ at }) => {
        expect(computed(at(part("track")), "height"), "track").toBe("12px");
        const thumb = at(part("thumb"));
        expect([computed(thumb, "height"), computed(thumb, "width")]).toEqual(["25px", "35px"]);
      },
    },
    {
      ...holds,
      id: `${component}.look.radius`,
      says: "radius rounds the track, the bar and the thumb, xl unless given",
      about: "prop radius",
      fixture: slider(),
      assert: ({ at, update }) => {
        const corners = () => [
          getComputedStyle(at(part("track")), "::before").borderTopLeftRadius,
          computed(at(part("bar")), "border-top-left-radius"),
          computed(at(part("thumb")), "border-top-left-radius"),
        ];
        expect(corners(), "no radius").toEqual(Array(3).fill(radiusLengths.xl));
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(corners(), radius).toEqual(Array(3).fill(length));
        }
      },
    },
    {
      ...holds,
      id: `${component}.look.pointer-area`,
      says: "the area that takes a press is at least 24px thick at the smallest size",
      about: "part trackContainer",
      fixture: slider({ size: "xs" }),
      assert: ({ at }) => {
        expect(computed(at(part("trackContainer")), "height")).toBe("24px");
      },
    },
    {
      ...holds,
      id: `${component}.look.disabled`,
      says: "disabled dims the track and the thumb and takes the thumb out of the tab order",
      about: "prop disabled",
      fixture: slider({ disabled: true }),
      assert: (rendered) => {
        const thumb = thumbOf(rendered);
        expect(computed(rendered.at(part("trackContainer")), "opacity")).toBe("0.5");
        expect([thumb.tabIndex, thumb.getAttribute("aria-disabled")], "disabled").toEqual([
          -1,
          "true",
        ]);
        rendered.update({ disabled: false });
        expect([thumb.tabIndex, thumb.getAttribute("aria-disabled")], "enabled").toEqual([0, null]);
      },
    },
    {
      ...holds,
      id: `${component}.label.always`,
      says: "the label shows at rest with labelAlwaysOn, and only then",
      about: "prop labelAlwaysOn",
      fixture: slider(),
      assert: async ({ all, update }) => {
        const shown = () => all(part("label")).length;
        expect(shown(), "off").toBe(0);
        update({ labelAlwaysOn: true });
        await expect.poll(shown).toBe(thumbs);
      },
    },
    {
      ...holds,
      id: `${component}.label.transition`,
      says: "the label comes in with the transition of labelTransitionProps",
      about: "prop labelTransitionProps",
      fixture: slider({ labelTransitionProps: { transition: "pop", duration: 5000 } }),
      assert: async ({ at, all, update }) => {
        update({ labelAlwaysOn: true });
        await expect.poll(() => all(part("label")).length).toBe(thumbs);
        expect(computed(at(part("label")), "transition-duration")).toContain("5s");
      },
    },
    {
      ...holds,
      id: `${component}.label.hover`,
      says: "the label shows while the pointer is on the track, unless showLabelOnHover is false",
      about: "prop showLabelOnHover",
      fixture: slider(),
      assert: async ({ at, all, update }) => {
        const area = at(part("trackContainer"));
        const shown = () => all(part("label")).length;
        expect(shown(), "at rest").toBe(0);
        area.dispatchEvent(new MouseEvent("mouseenter"));
        await expect.poll(shown).toBe(thumbs);
        update({ showLabelOnHover: false });
        await expect.poll(shown).toBe(0);
      },
    },
    ...variableCases.map(([variable, says, given, read]): Entry => ({
      ...holds,
      id: `${component}.variables.${variable.slice(2)}`,
      says: `${variable} on the root is the ${says}`,
      about: `variable ${variable}`,
      fixture: slider({ style: { [variable]: given } }),
      assert: (rendered) => {
        expect(read(rendered)).toBe(given);
      },
    })),
  ];
}
