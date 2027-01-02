import { expect } from "vite-plus/test";
import {
  computed,
  elementRoot,
  fixture,
  unbuilt,
  pixelsInRem,
  loadedOrFailed,
} from "#/spec/fixtures.ts";
import { type FunctionSpec, linkRoot, type PropsOf, type Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "src",
    "fallbackSrc",
    "onError",
    "fit",
    "radius",
    "component",
    "renderRoot",
    "mod",
    "style",
  ],
  parts: ["root"],
  variables: ["--image-radius", "--image-object-fit"],
  exports: [],
} as const satisfies Reference;

const drawn = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="${color}"/></svg>`)}`;

const photo = drawn("teal");
const nextPhoto = drawn("navy");
const spare = drawn("gray");
const broken = "data:image/png;base64,broken";
const nextBroken = "data:image/png;base64,damaged";

const alt = "A tea house";

const image = (props: PropsOf<"Image"> = {}) => fixture("Image", { alt, src: photo, ...props });

const shown = (root: HTMLElement) => ({
  src: root.getAttribute("src"),
  fallback: root.hasAttribute("data-fallback"),
});

const becomes = async (root: HTMLElement, src: string | null, fallback: boolean) => {
  await loadedOrFailed(root);
  await expect.poll(() => shown(root), { message: "the image shown" }).toEqual({ src, fallback });
};

const loaded = async (root: HTMLElement) => {
  await loadedOrFailed(root);
  expect(
    root instanceof HTMLImageElement && root.naturalWidth,
    "the width of the loaded image",
  ).toBe(40);
};

const failures = () => {
  const events: Event[] = [];
  return { events, onError: (event: Event) => void events.push(event) };
};

const noFallback = failures();
const withFallback = failures();
const failingFallback = failures();

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

const cornerOf = (root: HTMLElement) => computed(root, "border-top-left-radius");

export const imageSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Image",
      reference,
      fixture: (props) => unbuilt("Image", { alt, src: photo, ...props }),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    {
      id: "Image.layout.defaults",
      says: "with a src alone the root is a block as wide as the box around it, which it covers with square corners",
      about: "every part",
      fixture: unbuilt("Box", { w: 200 }, [image()]),
      assert: ({ root }) => {
        const shownImage = root.firstElementChild;
        if (!(shownImage instanceof HTMLElement)) throw new Error("The box holds no image.");
        expect(computed(shownImage, "display"), "display").toBe("block");
        expect(computed(shownImage, "width"), "width").toBe("200px");
        expect(computed(shownImage, "object-fit"), "object-fit").toBe("cover");
        expect(cornerOf(shownImage), "radius").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Image.layout.border-box",
      says: "the root counts its padding and its border inside the box around it",
      about: "every part",
      fixture: unbuilt("Box", { w: 200 }, [image({ p: 12, bd: "2px solid" })]),
      assert: ({ root }) => {
        expect(root.firstElementChild?.getBoundingClientRect().width, "width").toBe(200);
      },
      status: "holds",
    },
    {
      id: "Image.layout.native-control-font",
      says: "an Image rendered as an input, whose alt shows until it loads, takes the font of the text around it, and as a pre it keeps its own",
      about: "prop component",
      fixture: unbuilt("Box", { ff: "serif", fz: 21 }, [
        unbuilt("Image", { component: "input", type: "image", alt }),
        unbuilt("Image", { component: "pre" }),
      ]),
      assert: ({ root }) => {
        const [input, pre] = root.children;
        expect(computed(input, "font-family"), "font-family of the input").toBe("serif");
        expect(computed(input, "font-size"), "font-size of the input").toBe("21px");
        expect(computed(pre, "font-family"), "font-family of the pre").toBe("monospace");
      },
      status: "holds",
    },
    {
      id: "Image.layout.unstyled",
      says: "unstyled drops the width, the fit and the corners, and keeps the stable class, the variables and the fallback",
      about: "every part",
      fixture: image({
        unstyled: true,
        fit: "contain",
        radius: "10px",
        src: "",
        fallbackSrc: spare,
      }),
      assert: ({ root, classOf }) => {
        expect(computed(root, "object-fit"), "object-fit").toBe("fill");
        expect(cornerOf(root), "radius").toBe("0px");
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(computed(root, "--image-radius"), "--image-radius").toBe(pixelsInRem(10));
        expect(computed(root, "--image-object-fit"), "--image-object-fit").toBe("contain");
        expect(shown(root), "the image shown").toEqual({ src: spare, fallback: true });
      },
      status: "holds",
    },
    {
      id: "Image.fit.value",
      says: "fit sets object-fit to each of its keywords",
      about: "prop fit",
      fixture: image(),
      assert: ({ root, update }) => {
        for (const fit of ["contain", "fill", "none", "scale-down", "cover"]) {
          update({ fit });
          expect(computed(root, "object-fit"), fit).toBe(fit);
        }
      },
      status: "holds",
    },
    {
      id: "Image.fit.blank",
      says: "a blank fit and undefined write no variable and cover the box",
      about: "variable --image-object-fit",
      fixture: image({ fit: "contain" }),
      assert: ({ root, update }) => {
        expect(computed(root, "--image-object-fit"), "--image-object-fit").toBe("contain");
        for (const fit of ["", undefined]) {
          update({ fit });
          expect(computed(root, "--image-object-fit"), `--image-object-fit for ${fit}`).toBe("");
          expect(computed(root, "object-fit"), `object-fit for ${fit}`).toBe("cover");
        }
      },
      status: "holds",
    },
    {
      id: "Image.radius.scale",
      says: "radius takes each key of the radius scale, xs to xl, each rounder than the one before",
      about: "prop radius",
      fixture: image(),
      assert: ({ root, update }) => {
        const radii = steps.map((radius) => {
          update({ radius });
          return Number.parseFloat(cornerOf(root));
        });
        expect(radii[0], "xs").toBeGreaterThan(0);
        expect(new Set(radii).size, "distinct radii").toBe(radii.length);
        expect(
          radii.toSorted((one, other) => one - other),
          "radii in the order of the scale",
        ).toEqual(radii);
      },
      status: "holds",
    },
    {
      id: "Image.radius.value",
      says: "radius takes a number as pixels, 0 included, a length, and one length for each corner",
      about: "variable --image-radius",
      fixture: image({ radius: 12 }),
      assert: ({ root, update }) => {
        expect(cornerOf(root), "a number").toBe("12px");
        update({ radius: 0 });
        expect(cornerOf(root), "0").toBe("0px");
        update({ radius: "10px" });
        expect(cornerOf(root), "a length").toBe("10px");
        update({ radius: "0 0 1rem 1rem" });
        expect(cornerOf(root), "the first of four").toBe("0px");
        expect(computed(root, "border-bottom-right-radius"), "the third of four").toBe("16px");
      },
      status: "holds",
    },
    {
      id: "Image.radius.theme-default",
      says: "with no radius the corners stay square under a theme with a defaultRadius",
      about: "prop radius",
      fixture: { ...image(), provider: { props: { theme: { defaultRadius: "3px" } } } },
      assert: ({ root }) => {
        expect(cornerOf(root), "radius").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Image.src.loads",
      says: "a src that loads is shown, with no data-fallback, also when fallbackSrc is given",
      about: "prop src",
      fixture: image({ fallbackSrc: spare }),
      assert: async ({ root }) => {
        await loaded(root);
        expect(shown(root), "the image shown").toEqual({ src: photo, fallback: false });
      },
      status: "holds",
    },
    {
      id: "Image.fallback.empty-src",
      says: "with no src, or an empty one, fallbackSrc is shown with data-fallback, and a src given later takes its place",
      about: "prop fallbackSrc",
      fixture: image({ src: undefined, fallbackSrc: spare }),
      assert: ({ root, update }) => {
        expect(shown(root), "no src").toEqual({ src: spare, fallback: true });
        update({ src: "" });
        expect(shown(root), "an empty src").toEqual({ src: spare, fallback: true });
        update({ src: photo });
        expect(shown(root), "a src").toEqual({ src: photo, fallback: false });
        update({ src: undefined });
        expect(shown(root), "no src again").toEqual({ src: spare, fallback: true });
      },
      status: "holds",
    },
    {
      id: "Image.fallback.none",
      says: "with neither a src nor a fallbackSrc, or both empty, the root has no src and no data-fallback",
      about: "prop fallbackSrc",
      fixture: image({ src: undefined }),
      assert: ({ root, update }) => {
        expect(shown(root), "neither").toEqual({ src: null, fallback: false });
        update({ src: "", fallbackSrc: "" });
        expect(shown(root), "both empty").toEqual({ src: null, fallback: false });
      },
      status: "holds",
    },
    {
      id: "Image.fallback.after-error",
      says: "a src that fails to load calls onError once with the event, then gives way to fallbackSrc with data-fallback",
      about: "prop onError",
      fixture: image({ src: broken, fallbackSrc: spare, onError: withFallback.onError }),
      assert: async ({ root }) => {
        await becomes(root, spare, true);
        await loaded(root);
        expect(
          withFallback.events.map((event) => event.type),
          "the events onError received",
        ).toEqual(["error"]);
      },
      status: "holds",
    },
    {
      id: "Image.fallback.given-late",
      says: "with no fallbackSrc a src that fails stays on the root and onError is called, and a fallbackSrc given after that is shown",
      about: "prop fallbackSrc",
      fixture: image({ src: broken, onError: noFallback.onError }),
      assert: async ({ root, update }) => {
        await loadedOrFailed(root);
        await expect.poll(() => noFallback.events.length, { message: "calls of onError" }).toBe(1);
        expect(shown(root), "no fallbackSrc").toEqual({ src: broken, fallback: false });
        update({ fallbackSrc: spare });
        expect(shown(root), "a fallbackSrc").toEqual({ src: spare, fallback: true });
        update({ fallbackSrc: undefined });
        expect(shown(root), "none again").toEqual({ src: broken, fallback: false });
      },
      status: "holds",
    },
    {
      id: "Image.fallback.fails-too",
      says: "a fallbackSrc that fails to load stays shown, and onError is called for it as for the src",
      about: "prop onError",
      fixture: image({
        src: broken,
        fallbackSrc: nextBroken,
        onError: failingFallback.onError,
      }),
      assert: async ({ root }) => {
        await becomes(root, nextBroken, true);
        await loadedOrFailed(root);
        await expect
          .poll(() => failingFallback.events.length, { message: "calls of onError" })
          .toBe(2);
        expect(shown(root), "the image shown").toEqual({ src: nextBroken, fallback: true });
      },
      status: "holds",
    },
    {
      id: "Image.fallback.new-src",
      says: "after a failure a new src is tried from the start, and so is the failed one when it is given again",
      about: "prop src",
      fixture: image({ src: broken, fallbackSrc: spare }),
      assert: async ({ root, update }) => {
        await becomes(root, spare, true);
        update({ src: nextPhoto });
        expect(shown(root), "a new src").toEqual({ src: nextPhoto, fallback: false });
        await loaded(root);
        update({ src: broken });
        expect(shown(root), "the failed src again").toEqual({ src: broken, fallback: false });
        await becomes(root, spare, true);
      },
      status: "holds",
    },
    {
      id: "Image.fallback.same-src",
      says: "after a failure the same src given again keeps the fallback",
      about: "prop src",
      fixture: image({ src: broken, fallbackSrc: spare }),
      assert: async ({ root, update }) => {
        await becomes(root, spare, true);
        update({ src: broken, alt: "The same src" });
        expect(root.getAttribute("alt"), "the prop given beside it").toBe("The same src");
        expect(shown(root), "the image shown").toEqual({ src: spare, fallback: true });
      },
      status: "holds",
    },
    {
      id: "Image.component.default",
      says: "with no component the root is an img that keeps its alt",
      about: "prop component",
      fixture: image(),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("img");
        expect(root.getAttribute("alt"), "alt").toBe(alt);
      },
      status: "holds",
    },
    {
      id: "Image.component.element",
      says: 'component="input" renders the root as an image button with the src and the look',
      about: "prop component",
      fixture: unbuilt("Image", { component: "input", type: "image", alt, src: photo, radius: 12 }),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("input");
        expect(root.getAttribute("src"), "src").toBe(photo);
        expect(cornerOf(root), "radius").toBe("12px");
      },
      status: "holds",
    },
    {
      id: "Image.component.function",
      says: "component given a function renders what it returns, given the src or the fallbackSrc, the attributes and the class Image puts on its root",
      about: "prop component",
      fixture: unbuilt("Image", {
        component: elementRoot("article"),
        "data-given": "given",
        fallbackSrc: spare,
      }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("src"), "src").toBe(spare);
        expect(article?.hasAttribute("data-fallback"), "data-fallback").toBe(true);
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "Image.render-root.carries",
      says: "the root renderRoot returns carries the src, the attributes and the corners Image gives it",
      about: "prop renderRoot",
      fixture: unbuilt("Image", {
        renderRoot: linkRoot,
        src: photo,
        radius: 12,
        "data-given": "given",
      }),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("src"), "src").toBe(photo);
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(cornerOf(root), "radius").toBe("12px");
      },
      status: "holds",
    },
    {
      id: "Image.style.over-own",
      says: "style wins over the root's own width, fit and corners",
      about: "prop style",
      fixture: image({
        fit: "contain",
        radius: "md",
        style: { width: "50px", "object-fit": "none", "border-radius": "3px" },
      }),
      assert: ({ root }) => {
        expect(computed(root, "width"), "width").toBe("50px");
        expect(computed(root, "object-fit"), "object-fit").toBe("none");
        expect(cornerOf(root), "radius").toBe("3px");
      },
      status: "holds",
    },
    ...rootPromises<typeof reference>("Image", (props) =>
      unbuilt("Image", { alt, src: photo, ...props }),
    ),
    {
      id: "Image.mod.over-fallback",
      says: "mod given a value for fallback writes it over the data-fallback Image writes",
      about: "prop mod",
      fixture: image({ src: undefined, fallbackSrc: spare, mod: { fallback: "from-the-mod" } }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-fallback"), "data-fallback").toBe("from-the-mod");
      },
      status: "holds",
    },
  ],
};
