import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["size"],
  parts: ["root"],
  variables: ["--kbd-fz"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const content = "Content";

const kbd = (props: Props = {}) => unbuilt("Kbd", props, content);

const pixels = (root: HTMLElement, property: string) =>
  Number.parseFloat(computed(root, property)).toFixed(1);

const measured = (root: HTMLElement) => ({
  fontSize: pixels(root, "font-size"),
  height: pixels(root, "height"),
  padding: pixels(root, "padding-inline-start"),
});

const fontSizes = { xs: "10px", sm: "12px", md: "14px", lg: "16px", xl: "20px" };
const drawnAt = (fontSize: number) => ({
  fontSize: fontSize.toFixed(1),
  height: (1.925 * fontSize + 1).toFixed(1),
  padding: (0.3 * fontSize).toFixed(1),
});
const small = drawnAt(12);

export const kbdSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Kbd",
      reference,
      fixture: kbd,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Kbd", kbd),
    {
      id: "Kbd.root.element",
      says: "the root is a kbd element that is one line high, however narrow its container is",
      about: "every part",
      fixture: fixture("Box", { w: 20 }, [unbuilt("Kbd", { "data-key": "" }, "Page Down")]),
      assert: ({ container }) => {
        const key = container.querySelector<HTMLElement>("[data-key]");
        if (key === null) throw new Error("the fixture renders no Kbd");
        expect(key.localName, "element").toBe("kbd");
        expect(key.getBoundingClientRect().height, "height").toBeCloseTo(24.1, 1);
        expect(key.scrollWidth, "the text overflows").toBeLessThanOrEqual(key.clientWidth);
      },
      status: "holds",
    },
    {
      id: "Kbd.root.words",
      says: "the space between two words of a key's name takes the width the font gives it",
      about: "every part",
      fixture: fixture("Kbd", {}, "Page Down"),
      assert: ({ root }) => {
        expect(computed(root, "word-spacing"), "word-spacing").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Kbd.size.default",
      says: "a Kbd with no size, or with an empty one, is drawn at sm",
      about: "prop size",
      fixture: fixture("Kbd", {}, content),
      assert: ({ root, update }) => {
        expect(measured(root), "no size").toEqual(small);
        update({ size: "sm" });
        expect(measured(root), "sm").toEqual(small);
        update({ size: "" });
        expect(measured(root), "an empty size").toEqual(small);
      },
      status: "holds",
    },
    {
      id: "Kbd.size.steps",
      says: "size gives the font size of each named step, and the height and the padding grow with it",
      about: "prop size",
      fixture: fixture("Kbd", {}, content),
      assert: ({ root, update }) => {
        const drawn = Object.entries(fontSizes).map(([size, fontSize]) => {
          update({ size });
          expect(computed(root, "font-size"), size).toBe(fontSize);
          return measured(root);
        });
        for (const [at, next] of drawn.slice(1).entries()) {
          const step = drawn[at];
          expect(Number.parseFloat(next.height), "height").toBeGreaterThan(
            Number.parseFloat(step?.height ?? ""),
          );
          expect(Number.parseFloat(next.padding), "padding").toBeGreaterThan(
            Number.parseFloat(step?.padding ?? ""),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Kbd.size.value",
      says: "size takes a number of pixels at the default root font size, which grows with it, or a CSS length",
      about: "prop size",
      fixture: fixture("Kbd", { size: 28 }, content),
      assert: ({ root, update }) => {
        expect(measured(root), "28").toEqual(drawnAt(28));
        update({ size: "3.5rem" });
        expect(measured(root), "3.5rem").toEqual(drawnAt(56));
        update({ size: 28 });
        const page = document.documentElement;
        const before = page.style.fontSize;
        page.style.fontSize = "32px";
        const grown = computed(root, "font-size");
        page.style.fontSize = before;
        expect(grown, "28 with a root font size of 32px").toBe("56px");
      },
      status: "holds",
    },
    {
      id: "Kbd.size.variable",
      says: "--kbd-fz sets the font size, and the height and the padding follow it",
      about: "variable --kbd-fz",
      fixture: fixture("Kbd", { style: { "--kbd-fz": "28px" } }, content),
      assert: ({ root }) => {
        expect(measured(root), "--kbd-fz").toEqual(drawnAt(28));
      },
      status: "holds",
    },
    {
      id: "Kbd.unstyled.plain",
      says: "unstyled leaves the browser's own look of a kbd element, whatever size is, and keeps the stable class",
      about: "every part",
      fixture: fixture("Kbd", { unstyled: true, size: "xl" }, content),
      assert: ({ root, container, classOf }) => {
        const plain = document.createElement("kbd");
        container.append(plain);
        for (const property of [
          "display",
          "font-family",
          "font-size",
          "background-image",
          "box-shadow",
        ]) {
          expect(computed(root, property), property).toBe(computed(plain, property));
        }
        plain.remove();
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
  ],
};
