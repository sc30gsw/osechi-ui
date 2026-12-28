import { expect } from "vite-plus/test";
import {
  computed,
  elementRoot,
  fixture,
  innerOf,
  testColours,
  unbuilt,
  pixelsInRem,
} from "#/spec/fixtures.ts";
import { type FunctionSpec, linkRoot, type PropsOf, type Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["src", "radius", "component", "renderRoot", "style"],
  parts: ["root"],
  variables: ["--background-image-radius"],
  exports: [],
} as const satisfies Reference;

const drawn = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="${color}"/></svg>`)}`;

const picture = drawn("teal");
const nextPicture = drawn("navy");

const content = "Tea house";

const { salmon, olive } = testColours;

const md = 992;

const gradient = `linear-gradient(${salmon}, ${olive})`;

const backgroundImage = (props: Partial<PropsOf<"BackgroundImage">> = {}) =>
  fixture("BackgroundImage", { src: picture, ...props }, content);

const pictureOf = (root: HTMLElement) => computed(root, "background-image");

const drawnFrom = (address: string) => `url("${new URL(address, document.baseURI).href}")`;

const fillOf = (root: HTMLElement) =>
  `${computed(root, "background-size")} at ${computed(root, "background-position")}`;

const filled = "cover at 50% 50%";

const cornerOf = (root: HTMLElement) => computed(root, "border-top-left-radius");

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

const firstPrintable = 0x20;
const lastPrintable = 0x7e;

const printableButBackslash = Array.from(
  { length: lastPrintable - firstPrintable + 1 },
  (_, index) => String.fromCharCode(firstPrintable + index),
).filter((character) => character !== "\\");

export const backgroundImageSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "BackgroundImage",
      reference,
      fixture: (props) => unbuilt("BackgroundImage", { src: picture, ...props }, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    {
      id: "BackgroundImage.layout.fill",
      says: "with a src alone the root is a block as wide as the box around it, which the centred picture covers, with square corners and no border",
      about: "every part",
      fixture: unbuilt("Box", { w: 200 }, [backgroundImage()]),
      assert: ({ root }) => {
        const inner = innerOf(root);
        expect(computed(inner, "display"), "display").toBe("block");
        expect(computed(inner, "width"), "width").toBe("200px");
        expect(fillOf(inner), "the picture's size and place").toBe(filled);
        expect(cornerOf(inner), "radius").toBe("0px");
        expect(computed(inner, "border-top-style"), "border").toBe("none");
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.layout.border-box",
      says: "the root counts its padding and its border inside the box around it",
      about: "every part",
      fixture: unbuilt("Box", { w: 200 }, [backgroundImage({ p: 12, bd: "2px solid" })]),
      assert: ({ root }) => {
        expect(innerOf(root).getBoundingClientRect().width, "width").toBe(200);
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.layout.native-control",
      says: "rendered as a button, disabled or not, the root has no border of the browser's own and takes the font of the text around it, and as a pre it keeps its own font",
      about: "prop component",
      fixture: unbuilt("Box", { ff: "serif", fz: 21 }, [
        unbuilt("BackgroundImage", { component: "button", src: picture }, content),
        unbuilt("BackgroundImage", { component: "button", src: picture, disabled: true }, content),
        unbuilt("BackgroundImage", { component: "pre", src: picture }, content),
      ]),
      assert: ({ root }) => {
        const [button, disabled, pre] = root.children;
        for (const control of [button, disabled]) {
          expect(computed(control, "border-top-style"), "border of the button").toBe("none");
          expect(computed(control, "font-family"), "font-family of the button").toBe("serif");
          expect(computed(control, "font-size"), "font-size of the button").toBe("21px");
        }
        expect(computed(pre, "font-family"), "font-family of the pre").toBe("monospace");
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.layout.unstyled",
      says: "unstyled drops the size and the place of the picture and the corners, and keeps the picture, the stable class and the variable",
      about: "every part",
      fixture: backgroundImage({ unstyled: true, radius: "10px" }),
      assert: ({ root, classOf }) => {
        expect(fillOf(root), "the picture's size and place").toBe("auto at 0% 0%");
        expect(cornerOf(root), "radius").toBe("0px");
        expect(pictureOf(root), "the picture").toBe(drawnFrom(picture));
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(computed(root, "--background-image-radius"), "--background-image-radius").toBe(
          pixelsInRem(10),
        );
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.src.picture",
      says: "src is the picture behind the content, a new src takes its place, and the root has no src attribute",
      about: "prop src",
      fixture: backgroundImage(),
      assert: ({ root, update }) => {
        expect(pictureOf(root), "the picture").toBe(drawnFrom(picture));
        expect(root.hasAttribute("src"), "a src attribute").toBe(false);
        update({ src: nextPicture });
        expect(pictureOf(root), "the new picture").toBe(drawnFrom(nextPicture));
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.src.any-address",
      says: "src may hold any printable character but a backslash, such as a space, a bracket or a quote, and a line break, and names the same file as in an img",
      about: "prop src",
      fixture: backgroundImage(),
      assert: ({ root, update }) => {
        for (const character of [...printableButBackslash, "\n", "\r\n", "\f", "é", "茶"]) {
          const src = `/tea${character}house.png`;
          update({ src });
          expect(pictureOf(root), JSON.stringify(src)).toBe(drawnFrom(src));
        }
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.src.as-css",
      says: "a src that is already quoted or escaped as CSS wants it is taken as such",
      about: "prop src",
      fixture: backgroundImage(),
      assert: ({ root, update }) => {
        for (const src of [
          '"/tea house (1).png"',
          "'/tea house (1).png'",
          "/tea\\ house\\ \\(1\\).png",
        ]) {
          update({ src });
          expect(pictureOf(root), src).toBe(drawnFrom("/tea house (1).png"));
        }
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.src.one-address",
      says: "a src that closes the url it is written in, or leaves a quote or an escape open, stays one address and declares nothing else",
      about: "prop src",
      fixture: backgroundImage(),
      assert: ({ root, update }) => {
        for (const src of [
          "/a.png), url(/b.png",
          `/a.png);background-color:${salmon};--x:(`,
          `"/a.png");background-color:${salmon};--x:("`,
          "/a.png\\",
          '"/a.png',
          '/a.png"',
          "/a.png\\\n",
          "/a\\\r\nb.png",
        ]) {
          update({ src });
          expect(pictureOf(root), src).toBe(drawnFrom(src));
          expect(computed(root, "background-color"), `background-color for ${src}`).toBe(
            "rgba(0, 0, 0, 0)",
          );
        }
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.src.empty",
      says: "an empty src draws no picture, also over a picture of style, and with no src at all the picture of style shows",
      about: "prop src",
      fixture: backgroundImage({ src: "", style: { "background-image": gradient } }),
      assert: ({ root, update }) => {
        expect(pictureOf(root), "an empty src").toBe('url("")');
        update({ src: undefined });
        expect(pictureOf(root), "no src").toBe(gradient);
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.src.over-style",
      says: "src wins over a picture in style or styles, whose background-color shows under it",
      about: "prop style",
      fixture: backgroundImage({
        style: { "background-image": gradient, "background-color": olive },
      }),
      assert: ({ root, update }) => {
        expect(pictureOf(root), "over style").toBe(drawnFrom(picture));
        expect(computed(root, "background-color"), "background-color of style").toBe(olive);
        update({ style: `background: ${salmon}` });
        expect(pictureOf(root), "over a style string").toBe(drawnFrom(picture));
        expect(computed(root, "background-color"), "background of a style string").toBe(salmon);
        update({ style: undefined, styles: { root: { "background-image": gradient } } });
        expect(pictureOf(root), "over styles").toBe(drawnFrom(picture));
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.src.beside-bg",
      says: "a bg of one value takes the place of the picture, an empty one leaves it, and one with a breakpoint shows under the picture, which is drawn at its own size from the top left at each width that bg names",
      about: "prop src",
      fixture: backgroundImage({ bg: olive }),
      assert: async ({ root, update, atWidth }) => {
        for (const bg of [olive, { base: olive }]) {
          update({ bg });
          expect(computed(root, "background-color"), "bg").toBe(olive);
          expect(pictureOf(root), "the picture").toBe("none");
        }
        update({ bg: gradient });
        expect(pictureOf(root), "a gradient").toBe(gradient);
        update({ bg: { base: salmon, md: olive } });
        await atWidth(md - 1, () => {
          expect(computed(root, "background-color"), "bg below md").toBe(salmon);
          expect(pictureOf(root), "the picture below md").toBe(drawnFrom(picture));
          expect(fillOf(root), "its size and place below md").toBe("auto at 0% 0%");
        });
        await atWidth(md, () => {
          expect(computed(root, "background-color"), "bg from md").toBe(olive);
          expect(pictureOf(root), "the picture from md").toBe(drawnFrom(picture));
        });
        update({ bg: { md: olive } });
        await atWidth(md - 1, () => {
          expect(fillOf(root), "below a bg from md").toBe(filled);
        });
        await atWidth(md, () => {
          expect(fillOf(root), "a bg from md").toBe("auto at 0% 0%");
        });
        for (const bg of ["", undefined]) {
          update({ bg });
          expect(pictureOf(root), "no bg").toBe(drawnFrom(picture));
        }
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.radius.scale",
      says: "radius takes each key of the radius scale, xs to xl, each rounder than the one before",
      about: "prop radius",
      fixture: backgroundImage(),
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
      id: "BackgroundImage.radius.value",
      says: "radius takes a number as pixels, 0 included, a length, and one length for each corner",
      about: "variable --background-image-radius",
      fixture: backgroundImage({ radius: 12 }),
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
      id: "BackgroundImage.radius.theme-default",
      says: "with no radius the corners stay square under a theme with a defaultRadius",
      about: "prop radius",
      fixture: { ...backgroundImage(), provider: { props: { theme: { defaultRadius: "3px" } } } },
      assert: ({ root }) => {
        expect(cornerOf(root), "radius").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.nested.own-look",
      says: "one inside another with a radius starts from square corners",
      about: "every part",
      fixture: fixture("BackgroundImage", { src: picture, radius: "md" }, [backgroundImage()]),
      assert: ({ root }) => {
        expect(cornerOf(root), "outer radius").not.toBe("0px");
        expect(cornerOf(innerOf(root)), "inner radius").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.focus.ring",
      says: "rendered as a link the root shows the focus ring when it takes focus from the keyboard, and none without focus",
      about: "every part",
      fixture: unbuilt(
        "BackgroundImage",
        { component: "a", href: "#test-link", src: picture },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "outline-style"), "no focus").toBe("none");
        root.focus({ focusVisible: true });
        expect(computed(root, "outline-style"), "focus").toBe("solid");
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: backgroundImage(),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.component.default",
      says: "with no component the root is a div",
      about: "prop component",
      fixture: backgroundImage(),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("div");
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.component.element",
      says: 'component="a" renders the root as a link that keeps the href it is given, has the picture and is not underlined',
      about: "prop component",
      fixture: unbuilt(
        "BackgroundImage",
        { component: "a", href: "#test-link", src: picture },
        content,
      ),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "href").toBe("#test-link");
        expect(pictureOf(root), "the picture").toBe(drawnFrom(picture));
        expect(computed(root, "text-decoration-line"), "text-decoration-line").toBe("none");
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.component.function",
      says: "component given a function renders what it returns, given the attributes and the class BackgroundImage puts on its root, and no src",
      about: "prop component",
      fixture: unbuilt("BackgroundImage", {
        component: elementRoot("article"),
        "data-given": "given",
        src: picture,
      }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.hasAttribute("src"), "src").toBe(false);
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.render-root.carries",
      says: "the root renderRoot returns carries the picture, the attributes and the corners BackgroundImage gives it",
      about: "prop renderRoot",
      fixture: unbuilt(
        "BackgroundImage",
        { renderRoot: linkRoot, src: picture, radius: 12, "data-given": "given" },
        content,
      ),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(pictureOf(root), "the picture").toBe(drawnFrom(picture));
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(cornerOf(root), "radius").toBe("12px");
      },
      status: "holds",
    },
    {
      id: "BackgroundImage.style.over-own",
      says: "style wins over the root's own width, corners and the size and place of the picture",
      about: "prop style",
      fixture: backgroundImage({
        radius: "md",
        style: {
          width: "50px",
          "border-radius": "3px",
          "background-size": "contain",
          "background-position": "0 0",
        },
      }),
      assert: ({ root }) => {
        expect(computed(root, "width"), "width").toBe("50px");
        expect(cornerOf(root), "radius").toBe("3px");
        expect(fillOf(root), "the picture's size and place").toBe("contain at 0px 0px");
      },
      status: "holds",
    },
    ...rootPromises<typeof reference>("BackgroundImage", (props) =>
      unbuilt("BackgroundImage", { src: picture, ...props }, content),
    ),
  ],
};
