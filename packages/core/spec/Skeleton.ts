import { expect } from "vite-plus/test";
import { computed, fixture, radiusLengths, unbuilt, pixelsInRem } from "#/spec/fixtures.ts";
import type { FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["visible", "height", "width", "circle", "radius", "animate"],
  parts: ["root"],
  variables: ["--skeleton-height", "--skeleton-width", "--skeleton-radius"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const content = "Content";

const skeleton = (props: PropsOf<"Skeleton"> = {}) => fixture("Skeleton", props, content);

const plain = (props: Readonly<Record<string, unknown>>) => unbuilt("Skeleton", props, content);

type Layer = "::before" | "::after";

const layers = ["::before", "::after"] as const;

const drawn = (root: HTMLElement) =>
  layers.filter((layer) => getComputedStyle(root, layer).content !== "none");

const motionOf = (root: HTMLElement, layer: Layer = "::after") =>
  getComputedStyle(root, layer).animationName;

const cornersOf = (root: HTMLElement) =>
  ["top-left", "top-right", "bottom-right", "bottom-left"].map((corner) =>
    computed(root, `border-${corner}-radius`),
  );

const every = (radius: string) => [radius, radius, radius, radius];

const sizeOf = (root: HTMLElement) => {
  const { width, height } = root.getBoundingClientRect();
  return { width, height };
};

function innerOf(root: HTMLElement): HTMLElement {
  const inner = root.firstElementChild;
  if (!(inner instanceof HTMLElement)) throw new Error("The outer Skeleton holds no element.");
  return inner;
}

export const skeletonSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Skeleton",
      reference,
      fixture: plain,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Skeleton", plain),
    {
      id: "Skeleton.root.children",
      says: "the root is a div that holds the children, covered or not",
      about: "every part",
      fixture: skeleton(),
      assert: ({ root, update }) => {
        expect(root.localName, "element").toBe("div");
        expect(root.textContent, "covered").toBe(content);
        update({ visible: false });
        expect(root.textContent, "shown").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Skeleton.visible.covers",
      says: "visible, on by default, writes data-visible, clips the root and draws two layers that fill it over a child at z-index 9, the first of them opaque",
      about: "prop visible",
      fixture: skeleton({ height: 60 }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-visible"), "data-visible").toBe("");
        expect(computed(root, "overflow"), "overflow").toBe("hidden");
        expect(drawn(root), "layers").toEqual([...layers]);
        for (const layer of layers) {
          const style = getComputedStyle(root, layer);
          expect(style.position, `${layer} position`).toBe("absolute");
          expect([style.width, style.height], `${layer} size`).toEqual([
            `${root.clientWidth}px`,
            `${root.clientHeight}px`,
          ]);
          expect(Number(style.zIndex), `${layer} z-index`).toBeGreaterThan(9);
        }
        const { backgroundColor } = getComputedStyle(root, "::before");
        expect(backgroundColor, "the cover").toMatch(/^(?:rgb|color)\((?!.*\/)/);
      },
      status: "holds",
    },
    {
      id: "Skeleton.visible.busy",
      says: "the root is aria-busy while it covers its children, and a given aria-busy wins",
      about: "prop visible",
      fixture: skeleton(),
      assert: ({ root, update }) => {
        expect(root.getAttribute("aria-busy"), "covered").toBe("true");
        update({ visible: false });
        expect(root.hasAttribute("aria-busy"), "shown").toBe(false);
        update({ visible: true, "aria-busy": "false" });
        expect(root.getAttribute("aria-busy"), "given").toBe("false");
      },
      status: "holds",
    },
    {
      id: "Skeleton.visible.off",
      says: "visible={false} writes no data-visible, draws no layer and clips nothing, in the size and the corners the other props give",
      about: "prop visible",
      fixture: skeleton({ height: 60, width: 120, radius: 10 }),
      assert: ({ root, update }) => {
        update({ visible: false });
        expect(root.hasAttribute("data-visible"), "data-visible").toBe(false);
        expect(drawn(root), "layers").toEqual([]);
        expect(computed(root, "overflow"), "overflow").toBe("visible");
        expect(sizeOf(root), "size").toEqual({ width: 120, height: 60 });
        expect(cornersOf(root), "corners").toEqual(every("10px"));
        update({ visible: true });
        expect(drawn(root), "layers again").toEqual([...layers]);
      },
      status: "holds",
    },
    {
      id: "Skeleton.animate.moves",
      says: "animate, on by default, writes data-animate and moves the upper layer without end, while the root and the cover stand still",
      about: "prop animate",
      fixture: skeleton(),
      assert: ({ root }) => {
        expect(root.getAttribute("data-animate"), "data-animate").toBe("");
        expect(motionOf(root), "the upper layer").not.toBe("none");
        expect(getComputedStyle(root, "::after").animationIterationCount, "repeats").toBe(
          "infinite",
        );
        expect(motionOf(root, "::before"), "the cover").toBe("none");
        expect(computed(root, "animation-name"), "the root").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Skeleton.animate.off",
      says: "animate={false} writes no data-animate and moves nothing, and the cover stays",
      about: "prop animate",
      fixture: skeleton({ animate: false }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-animate"), "data-animate").toBe(false);
        expect(motionOf(root), "the upper layer").toBe("none");
        expect(drawn(root), "layers").toContain("::before");
      },
      status: "holds",
    },
    {
      id: "Skeleton.animate.reduced-motion",
      says: "nothing moves for a user who asks for reduced motion, and the cover and data-animate stay",
      about: "prop animate",
      fixture: skeleton(),
      media: { reducedMotion: true },
      assert: ({ root }) => {
        expect(motionOf(root), "the upper layer").toBe("none");
        expect(root.hasAttribute("data-animate"), "data-animate").toBe(true);
        expect(drawn(root), "layers").toContain("::before");
      },
      status: "holds",
    },
    {
      id: "Skeleton.animate.right-to-left",
      says: "the upper layer moves the other way where the text runs right to left",
      about: "prop animate",
      fixture: skeleton(),
      assert: ({ root, update }) => {
        const directionOf = () => getComputedStyle(root, "::after").animationDirection;
        expect(directionOf(), "left to right").toBe("normal");
        update({ dir: "rtl" });
        expect(directionOf(), "right to left").toBe("reverse");
      },
      status: "holds",
    },
    {
      id: "Skeleton.animate.nested-direction",
      says: 'the upper layer follows the nearest dir on the root or around it, through three levels that alternate from a right-to-left page; below them, and under dir="auto", the way is not promised',
      about: "prop animate",
      fixture: unbuilt("Box", { dir: "rtl" }, [
        unbuilt("Skeleton", {}),
        unbuilt("Box", { dir: "ltr" }, [
          unbuilt("Skeleton", {}),
          unbuilt("Skeleton", { dir: "rtl" }),
          unbuilt("Box", { dir: "rtl" }, [unbuilt("Skeleton", {})]),
        ]),
      ]),
      assert: ({ root }) => {
        const directions = [...root.querySelectorAll("[data-animate]")].map(
          (one) => getComputedStyle(one, "::after").animationDirection,
        );
        expect(directions, "page, inner part, its own dir, third level").toEqual([
          "reverse",
          "normal",
          "reverse",
          "reverse",
        ]);
      },
      status: "holds",
    },
    {
      id: "Skeleton.height.value",
      says: "height is a number of pixels, written in rem, or any CSS length, 0 included",
      about: "prop height",
      fixture: skeleton({ height: 80 }),
      assert: ({ root, update }) => {
        expect(computed(root, "--skeleton-height"), "variable").toBe(pixelsInRem(80));
        expect(sizeOf(root).height, "80").toBe(80);
        update({ height: "3rem" });
        expect(sizeOf(root).height, "3rem").toBe(48);
        update({ height: 0 });
        expect(sizeOf(root).height, "0").toBe(0);
      },
      status: "holds",
    },
    {
      id: "Skeleton.height.default",
      says: "with no height the root is as high as its children",
      about: "variable --skeleton-height",
      fixture: unbuilt("Skeleton", {}, [unbuilt("Box", { h: 33 })]),
      assert: ({ root }) => {
        expect(computed(root, "--skeleton-height"), "variable").toBe("");
        expect(sizeOf(root).height, "height").toBe(33);
      },
      status: "holds",
    },
    {
      id: "Skeleton.width.value",
      says: "width is a number of pixels, written in rem, or any CSS length, and fills the container unless it is given",
      about: "prop width",
      fixture: skeleton(),
      assert: ({ root, container, update }) => {
        expect(sizeOf(root).width, "no width").toBe(container.clientWidth);
        update({ width: 80 });
        expect(computed(root, "--skeleton-width"), "variable").toBe(pixelsInRem(80));
        expect(sizeOf(root).width, "80").toBe(80);
        update({ width: "50%" });
        expect(sizeOf(root).width, "50%").toBe(container.clientWidth / 2);
      },
      status: "holds",
    },
    {
      id: "Skeleton.size.style-props-win",
      says: "the style props w, h and bdrs win over width, height and radius, and give them back when taken away",
      about: "variable --skeleton-width",
      fixture: skeleton({ width: 80, height: 40, radius: 10 }),
      assert: ({ root, update }) => {
        update({ w: 90, h: 50, bdrs: 3 });
        expect(sizeOf(root), "w and h").toEqual({ width: 90, height: 50 });
        expect(cornersOf(root), "bdrs").toEqual(every("3px"));
        update({ w: undefined, h: undefined, bdrs: undefined });
        expect(sizeOf(root), "width and height").toEqual({ width: 80, height: 40 });
        expect(cornersOf(root), "radius").toEqual(every("10px"));
      },
      status: "holds",
    },
    {
      id: "Skeleton.size.border-box",
      says: "the root counts its padding inside the size it is given",
      about: "every part",
      fixture: skeleton({ width: 80, height: 60, p: 12 }),
      assert: ({ root }) => {
        expect(sizeOf(root), "size").toEqual({ width: 80, height: 60 });
      },
      status: "holds",
    },
    {
      id: "Skeleton.circle.value",
      says: "circle takes the width from height, whatever width says, and rounds the root fully, whatever radius says",
      about: "prop circle",
      fixture: skeleton({ height: 50, width: 120, radius: "xs", circle: true }),
      assert: ({ root, update }) => {
        expect(sizeOf(root), "circle").toEqual({ width: 50, height: 50 });
        expect(cornersOf(root), "corners").toEqual(every("1000px"));
        update({ circle: false });
        expect(sizeOf(root), "circle={false}").toEqual({ width: 120, height: 50 });
        expect(cornersOf(root), "corners for false").toEqual(every(radiusLengths.xs));
      },
      status: "holds",
    },
    {
      id: "Skeleton.circle.no-height",
      says: "circle with no height leaves the width that of the container",
      about: "prop circle",
      fixture: skeleton({ circle: true, width: 120 }),
      assert: ({ root, container }) => {
        expect(sizeOf(root).width, "width").toBe(container.clientWidth);
      },
      status: "holds",
    },
    {
      id: "Skeleton.radius.scale",
      says: "radius takes each key of the radius scale",
      about: "prop radius",
      fixture: skeleton(),
      assert: ({ root, update }) => {
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(cornersOf(root), radius).toEqual(every(length));
        }
      },
      status: "holds",
    },
    {
      id: "Skeleton.radius.length",
      says: "radius takes a number of pixels, written in rem, or any CSS length, 0 included",
      about: "variable --skeleton-radius",
      fixture: skeleton({ radius: 12 }),
      assert: ({ root, update }) => {
        expect(computed(root, "--skeleton-radius"), "variable").toBe(pixelsInRem(12));
        expect(cornersOf(root), "12").toEqual(every("12px"));
        update({ radius: "50%" });
        expect(cornersOf(root), "50%").toEqual(every("50%"));
        update({ radius: 0 });
        expect(cornersOf(root), "0").toEqual(every("0px"));
      },
      status: "holds",
    },
    {
      id: "Skeleton.radius.theme-default",
      says: "with no radius the root takes the theme's defaultRadius",
      about: "prop radius",
      fixture: {
        ...skeleton(),
        provider: { props: { theme: { defaultRadius: 17 } } },
      },
      assert: ({ root }) => {
        expect(cornersOf(root), "corners").toEqual(every("17px"));
      },
      status: "holds",
    },
    {
      id: "Skeleton.nested.own-defaults",
      says: "a Skeleton inside one with a height, a width and a radius takes none of them",
      about: "variable --skeleton-height",
      fixture: fixture("Skeleton", { visible: false, height: 200, width: 150, radius: 40, p: 20 }, [
        unbuilt("Skeleton", { "data-inner": "" }, [unbuilt("Box", { h: 12 })]),
      ]),
      assert: ({ root }) => {
        const inner = innerOf(root);
        expect(sizeOf(inner), "size").toEqual({ width: 110, height: 12 });
        expect(cornersOf(inner), "corners").not.toEqual(every("40px"));
      },
      status: "holds",
    },
  ],
};
