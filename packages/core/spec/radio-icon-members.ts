import { expect, vi } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, PropsOf } from "#/spec/format.ts";

type RadioIconEntry = FunctionEntry<{
  readonly props: readonly [];
  readonly parts: readonly [];
  readonly variables: readonly [];
  readonly exports: readonly ["RadioIcon"];
}>;

const { olive, salmon } = testColours;

const radioIconRef = vi.fn();

const radioIconIn = (box: PropsOf<"Box">, props: PropsOf<"RadioIcon"> = {}) =>
  fixture("Box", box, [fixture("RadioIcon", props)]);

const svgOf = (root: HTMLElement) => root.querySelector("svg") as SVGSVGElement;

const sizeOfSvg = (root: HTMLElement) => [
  computed(svgOf(root), "width"),
  computed(svgOf(root), "height"),
];

export const radioIconEntries: readonly RadioIconEntry[] = [
  {
    id: "Radio.radio-icon.size",
    says: "size is the width and the height of a RadioIcon, a number of pixels written in rem or a CSS length, and a style of its own wins over it",
    about: "export RadioIcon",
    status: "holds",
    fixture: radioIconIn({}, { size: 24 }),
    assert: ({ root, update }) => {
      expect(sizeOfSvg(root), "a number").toEqual(["24px", "24px"]);
      expect(svgOf(root).style.width, "as it is written").toBe("1.5rem");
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
    id: "Radio.radio-icon.default-size",
    says: "a RadioIcon with no size writes no width and no height, so the element that holds it decides them",
    about: "export RadioIcon",
    status: "holds",
    fixture: radioIconIn({ w: 48, h: 40 }),
    assert: ({ root }) => {
      const { width, height } = svgOf(root).style;
      expect([width, height], "its style").toEqual(["", ""]);
      expect(["width", "height"].filter((name) => svgOf(root).hasAttribute(name))).toEqual([]);
      expect(computed(svgOf(root), "width"), "in a box of 48 pixels").toBe("48px");
    },
  },
  {
    id: "Radio.radio-icon.root",
    says: "a RadioIcon is one svg that takes the attributes, the class and the ref of an svg, and draws in the text colour what a chosen Radio draws",
    about: "export RadioIcon",
    status: "holds",
    fixture: fixture("Box", { style: { color: salmon } }, [
      fixture("RadioIcon", {
        id: "given",
        class: "spec-consumer",
        ref: (element: SVGSVGElement) => radioIconRef(element),
      }),
      unbuilt("Radio", { "aria-label": "Agree", checked: true }),
    ]),
    assert: ({ root }) => {
      const icon = svgOf(root);
      const [drawn, drawnByTheRadio] = [...root.querySelectorAll("circle")];
      expect(icon.id, "its id").toBe("given");
      expect(icon.classList.contains("spec-consumer"), "the given class").toBe(true);
      expect(radioIconRef.mock.calls, "what ref got").toEqual([[icon]]);
      expect(drawn.getAttribute("r"), "its drawing").toBe(drawnByTheRadio.getAttribute("r"));
      expect(computed(drawn, "fill"), "its colour").toBe(salmon);
    },
  },
  {
    id: "Radio.radio-icon.accessibility",
    says: 'a RadioIcon is hidden from assistive technology, and one given role="img", a name and aria-hidden="false" is an image with no accessibility violation',
    about: "export RadioIcon",
    status: "holds",
    fixture: radioIconIn({}, { size: "1rem" }),
    assert: async ({ root, update, axe }) => {
      expect(svgOf(root).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      update({ role: "img", "aria-label": "Chosen", "aria-hidden": "false" }, 1);
      expect(svgOf(root).getAttribute("aria-hidden"), "the given aria-hidden").toBe("false");
      expect(await axe(), "a named image").toEqual([]);
    },
  },
];
