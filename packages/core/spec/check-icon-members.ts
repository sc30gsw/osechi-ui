import { expect, vi } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, PropsOf } from "#/spec/format.ts";

type CheckIconEntry = FunctionEntry<{
  readonly props: readonly [];
  readonly parts: readonly [];
  readonly variables: readonly [];
  readonly exports: readonly ["CheckIcon"];
}>;

const { olive, salmon } = testColours;

const checkIconRef = vi.fn();

const checkIconIn = (box: PropsOf<"Box">, props: PropsOf<"CheckIcon"> = {}) =>
  fixture("Box", box, [fixture("CheckIcon", props)]);

const svgOf = (root: HTMLElement) => root.querySelector("svg") as SVGSVGElement;

const sizeOfSvg = (root: HTMLElement) => [
  computed(svgOf(root), "width"),
  computed(svgOf(root), "height"),
];

export const checkIconEntries: readonly CheckIconEntry[] = [
  {
    id: "Checkbox.check-icon.size",
    says: "size is the width and the height of a CheckIcon, a number of pixels written in rem or a CSS length, and a style of its own wins over it",
    about: "export CheckIcon",
    status: "holds",
    fixture: checkIconIn({}, { size: 24 }),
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
    id: "Checkbox.check-icon.default-size",
    says: "a CheckIcon with no size writes no width and no height, so the element that holds it decides them",
    about: "export CheckIcon",
    status: "holds",
    fixture: checkIconIn({ w: 48, h: 40 }),
    assert: ({ root }) => {
      const { width, height } = svgOf(root).style;
      expect([width, height], "its style").toEqual(["", ""]);
      expect(["width", "height"].filter((name) => svgOf(root).hasAttribute(name))).toEqual([]);
      expect(computed(svgOf(root), "width"), "in a box of 48 pixels").toBe("48px");
    },
  },
  {
    id: "Checkbox.check-icon.root",
    says: "a CheckIcon is one svg that takes the attributes, the class and the ref of an svg, and draws in the text colour what a ticked Checkbox draws",
    about: "export CheckIcon",
    status: "holds",
    fixture: fixture("Box", { style: { color: salmon } }, [
      fixture("CheckIcon", {
        id: "given",
        class: "spec-consumer",
        ref: (element: SVGSVGElement) => checkIconRef(element),
      }),
      unbuilt("Checkbox", { "aria-label": "Agree", checked: true }),
    ]),
    assert: ({ root }) => {
      const icon = svgOf(root);
      const [drawn, drawnByCheckbox] = [...root.querySelectorAll("path")];
      expect(icon.id, "its id").toBe("given");
      expect(icon.classList.contains("spec-consumer"), "the given class").toBe(true);
      expect(checkIconRef.mock.calls, "what ref got").toEqual([[icon]]);
      expect(drawn.getAttribute("d"), "its drawing").toBe(drawnByCheckbox.getAttribute("d"));
      expect(computed(drawn, "stroke"), "its colour").toBe(salmon);
    },
  },
  {
    id: "Checkbox.check-icon.accessibility",
    says: 'a CheckIcon is hidden from assistive technology, and one given role="img", a name and aria-hidden="false" is an image with no accessibility violation',
    about: "export CheckIcon",
    status: "holds",
    fixture: checkIconIn({}, { size: "1rem" }),
    assert: async ({ root, update, axe }) => {
      expect(svgOf(root).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      update({ role: "img", "aria-label": "Done", "aria-hidden": "false" }, 1);
      expect(svgOf(root).getAttribute("aria-hidden"), "the given aria-hidden").toBe("false");
      expect(await axe(), "a named image").toEqual([]);
    },
  },
];
