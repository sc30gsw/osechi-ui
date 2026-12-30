import { expect, vi } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, Props, PropsOf } from "#/spec/format.ts";

type IconName = "CheckIcon" | "RadioIcon";

type InlineIconEntry<Name extends IconName> = FunctionEntry<{
  readonly props: readonly [];
  readonly parts: readonly [];
  readonly variables: readonly [];
  readonly exports: readonly [Name];
}>;

type InlineIcon<Name extends IconName> = {
  readonly component: "Checkbox" | "Radio";
  readonly prefix: "Checkbox.check-icon" | "Radio.radio-icon";
  readonly icon: Name;
  readonly shape: "circle" | "path";
  readonly drawing: string;
  readonly paint: "fill" | "stroke";
  readonly drawnIn: string;
};

const { olive, salmon } = testColours;

const svgOf = (root: HTMLElement) => root.querySelector("svg") as SVGSVGElement;

const sizeOfSvg = (root: HTMLElement) => [
  computed(svgOf(root), "width"),
  computed(svgOf(root), "height"),
];

export function inlineIconEntries<Name extends IconName>({
  component,
  prefix,
  icon,
  shape,
  drawing,
  paint,
  drawnIn,
}: InlineIcon<Name>): readonly InlineIconEntry<Name>[] {
  const built: IconName = icon;
  const refs = vi.fn();
  const iconIn = (box: PropsOf<"Box">, props: Props = {}) =>
    fixture("Box", box, [unbuilt(built, props)]);
  return [
    {
      id: `${prefix}.size`,
      says: `size is the width and the height of a ${icon}, a number of pixels written in rem or a CSS length, and a style of its own wins over it`,
      about: `export ${icon}`,
      status: "holds",
      fixture: iconIn({}, { size: 24 }),
      assert: ({ root, update }) => {
        expect(sizeOfSvg(root), "a number").toEqual(["24px", "24px"]);
        expect(svgOf(root).style.width, "as it is written").toContain("1.5rem");
        update({ size: "2rem" }, 1);
        expect(sizeOfSvg(root), "a length").toEqual(["32px", "32px"]);
        update({ style: { width: "10px", color: olive } }, 1);
        expect(sizeOfSvg(root), "a style over it").toEqual(["10px", "32px"]);
        expect(computed(svgOf(root), "color"), "the rest of the style").toBe(olive);
        update({ style: "height: 12px" }, 1);
        expect(sizeOfSvg(root), "a style in text over it").toEqual(["32px", "12px"]);
      },
    },
    {
      id: `${prefix}.default-size`,
      says: `a ${icon} with no size writes no width and no height, so the element that holds it decides them`,
      about: `export ${icon}`,
      status: "holds",
      fixture: iconIn({ w: 48, h: 40 }),
      assert: ({ root }) => {
        const { width, height } = svgOf(root).style;
        expect([width, height], "its style").toEqual(["", ""]);
        expect(["width", "height"].filter((name) => svgOf(root).hasAttribute(name))).toEqual([]);
        expect(computed(svgOf(root), "width"), "in a box of 48 pixels").toBe("48px");
      },
    },
    {
      id: `${prefix}.root`,
      says: `a ${icon} is one svg that takes the attributes, the class and the ref of an svg, and draws in the text colour what ${drawnIn} draws`,
      about: `export ${icon}`,
      status: "holds",
      fixture: fixture("Box", { style: { color: salmon } }, [
        unbuilt(built, {
          id: "given",
          class: "spec-consumer",
          ref: (element: SVGSVGElement) => refs(element),
        }),
        unbuilt(component, { "aria-label": "Agree", checked: true }),
      ]),
      assert: ({ root }) => {
        const icon = svgOf(root);
        const [drawn, drawnByTheControl] = [...root.querySelectorAll(shape)];
        expect(icon.id, "its id").toBe("given");
        expect(icon.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(refs.mock.calls, "what ref got").toEqual([[icon]]);
        expect(drawn.getAttribute(drawing), "its drawing").toBe(
          drawnByTheControl.getAttribute(drawing),
        );
        expect(computed(drawn, paint), "its colour").toBe(salmon);
      },
    },
    {
      id: `${prefix}.accessibility`,
      says: `a ${icon} is hidden from assistive technology, and one given role="img", a name and aria-hidden="false" is an image with no accessibility violation`,
      about: `export ${icon}`,
      status: "holds",
      fixture: iconIn({}, { size: "1rem" }),
      assert: async ({ root, update, axe }) => {
        expect(svgOf(root).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
        update({ role: "img", "aria-label": "Done", "aria-hidden": "false" }, 1);
        expect(svgOf(root).getAttribute("aria-hidden"), "the given aria-hidden").toBe("false");
        expect(await axe(), "a named image").toEqual([]);
      },
    },
  ];
}
