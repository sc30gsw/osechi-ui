import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["ratio"],
  parts: ["root"],
  variables: ["--ar-ratio"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const content = "Content";

const framed = (props: Props = {}) => unbuilt("AspectRatio", props, content);

const box = (props: Props = {}) => unbuilt("Box", props);

const media = (component: "img" | "video" | "canvas" | "input" | "object") => box({ component });

const childrenOf = (root: HTMLElement) => [...root.children] as HTMLElement[];

const sizes = (root: HTMLElement) =>
  childrenOf(root).map((child) => {
    const { width, height } = child.getBoundingClientRect();
    return [width, height];
  });

export const aspectRatioSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "AspectRatio",
      reference,
      fixture: framed,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("AspectRatio", framed),
    {
      id: "AspectRatio.ratio.default",
      says: "with no ratio a direct child is as wide as the root and as high as it is wide, and --ar-ratio is 1",
      about: "variable --ar-ratio",
      fixture: unbuilt("AspectRatio", { w: 320 }, [box()]),
      assert: ({ root }) => {
        expect(sizes(root), "the child").toEqual([[320, 320]]);
        expect(computed(root, "--ar-ratio"), "--ar-ratio").toBe("1");
      },
      status: "holds",
    },
    {
      id: "AspectRatio.ratio.number",
      says: "ratio is the child's width over its height, and the child follows a change of it",
      about: "prop ratio",
      fixture: unbuilt("AspectRatio", { w: 320, ratio: 16 / 9 }, [box()]),
      assert: ({ root, update }) => {
        expect(sizes(root), "16 / 9").toEqual([[320, 180]]);
        update({ ratio: 1 / 2 });
        expect(sizes(root), "1 / 2").toEqual([[320, 640]]);
      },
      status: "holds",
    },
    {
      id: "AspectRatio.ratio.missing",
      says: "ratio given null or undefined draws the default, 1",
      about: "prop ratio",
      fixture: unbuilt("AspectRatio", { w: 320, ratio: null }, [box()]),
      assert: ({ root, update }) => {
        expect(sizes(root), "null").toEqual([[320, 320]]);
        update({ ratio: undefined });
        expect(sizes(root), "undefined").toEqual([[320, 320]]);
      },
      status: "holds",
    },
    {
      id: "AspectRatio.ratio.from-the-variable",
      says: "--ar-ratio given through vars is the ratio the child takes, over the prop",
      about: "variable --ar-ratio",
      fixture: unbuilt(
        "AspectRatio",
        { w: 320, ratio: 1, vars: () => ({ root: { "--ar-ratio": "2" } }) },
        [box()],
      ),
      assert: ({ root }) => {
        expect(sizes(root), "the child").toEqual([[320, 160]]);
      },
      status: "holds",
    },
    {
      id: "AspectRatio.layout.root",
      says: "the root is a div as wide as its parent and never wider, whatever w says",
      about: "every part",
      fixture: unbuilt("Box", { w: 240 }, [unbuilt("AspectRatio", { w: 600 }, [box()])]),
      assert: ({ root }) => {
        const [ratio] = childrenOf(root);
        expect(ratio?.localName, "element").toBe("div");
        expect(ratio?.getBoundingClientRect().width, "width").toBe(240);
      },
      status: "holds",
    },
    {
      id: "AspectRatio.children.each",
      says: "every direct child takes the ratio, and an element inside a child does not",
      about: "every part",
      fixture: unbuilt("AspectRatio", { w: 320, ratio: 2 }, [
        unbuilt("Box", {}, [box({ h: 10, w: 10 })]),
        box(),
      ]),
      assert: ({ root }) => {
        expect(sizes(root), "the children").toEqual([
          [320, 160],
          [320, 160],
        ]);
        const inside = root.firstElementChild?.firstElementChild as HTMLElement;
        expect(computed(inside, "aspect-ratio"), "an element inside a child").toBe("auto");
      },
      status: "holds",
    },
    {
      id: "AspectRatio.children.padding",
      says: "a child's padding counts in its size, so it does not leave the root",
      about: "every part",
      fixture: unbuilt("AspectRatio", { w: 320, ratio: 2 }, [box({ p: 20 })]),
      assert: ({ root }) => {
        expect(sizes(root), "the child").toEqual([[320, 160]]);
      },
      status: "holds",
    },
    {
      id: "AspectRatio.children.media",
      says: "a direct img or video covers its box, and a canvas, an input or an object keeps its own object-fit",
      about: "every part",
      fixture: unbuilt("AspectRatio", { w: 320 }, [
        media("img"),
        media("video"),
        media("canvas"),
        media("input"),
        media("object"),
      ]),
      assert: ({ root }) => {
        expect(
          childrenOf(root).map((child) => computed(child, "object-fit")),
          "img, video, canvas, input, object",
        ).toEqual(["cover", "cover", "fill", "fill", "fill"]);
      },
      status: "holds",
    },
    {
      id: "AspectRatio.children.image-fit",
      says: "an Image keeps the fit it is given, and covers its box without one",
      about: "every part",
      fixture: unbuilt("AspectRatio", { w: 320 }, [
        unbuilt("Image", { fit: "contain" }),
        unbuilt("Image", {}),
      ]),
      assert: ({ root }) => {
        expect(
          childrenOf(root).map((child) => computed(child, "object-fit")),
          "with fit, without",
        ).toEqual(["contain", "cover"]);
      },
      status: "holds",
    },
    {
      id: "AspectRatio.children.style-element",
      says: "a style element among the children takes no ratio and no width",
      about: "every part",
      fixture: unbuilt("AspectRatio", { w: 320 }, [box({ component: "style" }), box()]),
      assert: ({ root }) => {
        const [sheet] = childrenOf(root);
        if (sheet === undefined) throw new Error("the fixture renders no child");
        expect(computed(sheet, "aspect-ratio"), "aspect-ratio").toBe("auto");
        expect(computed(sheet, "width"), "width").toBe("auto");
      },
      status: "holds",
    },
    {
      id: "AspectRatio.children.keeps-own-style",
      says: "a child's own style wins over the ratio, the width and the object-fit",
      about: "every part",
      fixture: unbuilt("AspectRatio", { w: 320, ratio: 2 }, [
        box({ style: { "aspect-ratio": "4", width: "200px" } }),
        box({ component: "img", style: { "object-fit": "contain" } }),
      ]),
      assert: ({ root }) => {
        const [first, second] = childrenOf(root);
        if (first === undefined || second === undefined) throw new Error("two children render");
        expect(sizes(root)[0], "aspect-ratio and width").toEqual([200, 50]);
        expect(computed(second, "object-fit"), "object-fit").toBe("contain");
      },
      status: "holds",
    },
    {
      id: "AspectRatio.children.keeps-own-class",
      says: "a child's own class wins over the ratio and the width",
      about: "every part",
      fixture: unbuilt("AspectRatio", { w: 320, ratio: 2 }, [box({ class: "spec-own-size" })]),
      assert: ({ root }) => {
        const sheet = document.createElement("style");
        sheet.textContent = ".spec-own-size{aspect-ratio:4;width:200px}";
        document.head.append(sheet);
        try {
          expect(sizes(root), "the child").toEqual([[200, 50]]);
        } finally {
          sheet.remove();
        }
      },
      status: "holds",
    },
    {
      id: "AspectRatio.children.keeps-own-style-props",
      says: "a child's own w and h win over the width and the ratio",
      about: "every part",
      fixture: unbuilt("AspectRatio", { w: 320, ratio: 2 }, [box({ w: 200, h: 30 })]),
      assert: ({ root }) => {
        expect(sizes(root), "the child").toEqual([[200, 30]]);
      },
      status: "holds",
    },
    {
      id: "AspectRatio.unstyled.drops-look",
      says: "unstyled drops the root's max-width and leaves the children as they are",
      about: "every part",
      fixture: unbuilt("AspectRatio", { unstyled: true, ratio: 2, w: 320 }, [
        box({ h: 10 }),
        media("img"),
      ]),
      assert: ({ root }) => {
        const [first, image] = childrenOf(root);
        if (first === undefined || image === undefined) throw new Error("two children render");
        expect(computed(root, "max-width"), "max-width").toBe("none");
        expect(sizes(root)[0], "the child").toEqual([320, 10]);
        expect(computed(first, "aspect-ratio"), "aspect-ratio").toBe("auto");
        expect(computed(image, "object-fit"), "object-fit").toBe("fill");
      },
      status: "holds",
    },
    {
      id: "AspectRatio.unstyled.keeps-variable",
      says: "with unstyled, ratio still writes --ar-ratio on the root",
      about: "variable --ar-ratio",
      fixture: unbuilt("AspectRatio", { unstyled: true, ratio: 2 }, [box()]),
      assert: ({ root }) => {
        expect(computed(root, "--ar-ratio"), "--ar-ratio").toBe("2");
      },
      status: { until: "Group 2", fails: "--ar-ratio: expected" },
    },
  ],
};
