import { expect } from "vite-plus/test";
import {
  computed,
  computedAs,
  elementRoot,
  fixture,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import {
  type AnyNode,
  type FunctionSpec,
  linkRoot,
  type PropsOf,
  type Reference,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "component",
    "gradient",
    "inherit",
    "inline",
    "lineClamp",
    "mod",
    "renderRoot",
    "size",
    "span",
    "textWrap",
    "truncate",
    "variant",
  ],
  parts: ["root"],
  variables: ["--text-fz", "--text-lh", "--text-gradient", "--text-line-clamp", "--text-text-wrap"],
  exports: [],
} as const satisfies Reference;

const content = "Content";

const { salmon } = testColours;

const long = "Some text that is far too long for a narrow box ".repeat(4);

const directions = [
  { around: [{ dir: "rtl" }, { dir: "ltr" }], page: "ltr" },
  { around: [{ dir: "rtl" }, { dir: "ltr" }, { dir: "rtl" }], page: "rtl" },
  { around: [{ dir: "rtl" }, { dir: "auto" }], page: "rtl" },
  { around: [{ dir: "rtl", lang: "en" }], page: "rtl" },
  { around: [{ dir: "ltr", lang: "ar" }], page: "ltr" },
] as const;

const steps = [
  ["xs", "12px", "16px"],
  ["sm", "14px", "20px"],
  ["md", "16px", "24px"],
  ["lg", "18px", "28px"],
  ["xl", "20px", "28px"],
] as const;

const text = (props: PropsOf<"Text"> = {}, children = content) => fixture("Text", props, children);

const type = (root: HTMLElement) => ({
  size: computed(root, "font-size"),
  line: computed(root, "line-height"),
  weight: computed(root, "font-weight"),
});

export const textSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Text",
      reference,
      fixture: (props) => unbuilt("Text", props, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Text", (props) => unbuilt("Text", props, content)),
    {
      id: "Text.size.default",
      says: "with no props the text takes the md steps of the font-size and line-height scales, at weight 400, with no margin, padding or decoration",
      about: "prop size",
      fixture: text(),
      assert: ({ root }) => {
        expect(type(root), "type").toEqual({ size: "16px", line: "24px", weight: "400" });
        expect(computed(root, "margin-top"), "margin-top").toBe("0px");
        expect(computed(root, "margin-bottom"), "margin-bottom").toBe("0px");
        expect(computed(root, "padding-left"), "padding-left").toBe("0px");
        expect(computed(root, "text-decoration-line"), "text-decoration-line").toBe("none");
        expect(computed(root, "--text-fz"), "--text-fz").toBe("");
      },
      status: "holds",
    },
    {
      id: "Text.size.scale",
      says: "size given each of xs to xl takes that step of the font-size and the line-height scale, and writes data-size",
      about: "variable --text-fz",
      fixture: text(),
      assert: ({ root, update }) => {
        for (const [size, font, line] of steps) {
          update({ size });
          expect([computed(root, "font-size"), computed(root, "line-height")], size).toEqual([
            font,
            line,
          ]);
          expect(root.getAttribute("data-size"), "data-size").toBe(size);
        }
      },
      status: "holds",
    },
    {
      id: "Text.size.heading",
      says: 'size="h1" takes the h1 step of both scales',
      about: "prop size",
      fixture: text({ size: "h1" }),
      assert: ({ root }) => {
        expect(type(root), "type").toEqual({ size: "36px", line: "40px", weight: "400" });
      },
      status: "holds",
    },
    {
      id: "Text.size.number",
      says: "size given a number, or its digits in a string, sets the font size and the line height to that many pixels in rem, and writes no data-size",
      about: "variable --text-lh",
      fixture: text({ size: 20 }),
      assert: ({ root, update }) => {
        for (const size of [20, "20"]) {
          update({ size });
          expect(computedAs("width", computed(root, "--text-fz")), "--text-fz").toBe("20px");
          expect(computedAs("width", computed(root, "--text-lh")), "--text-lh").toBe("20px");
          expect(type(root), "type").toEqual({ size: "20px", line: "20px", weight: "400" });
          expect(root.hasAttribute("data-size"), "data-size").toBe(false);
        }
      },
      status: "holds",
    },
    {
      id: "Text.size.length",
      says: "size given a CSS length sets both the font size and the line height to it",
      about: "prop size",
      fixture: text({ size: "1.5rem" }),
      assert: ({ root }) => {
        expect(type(root), "type").toEqual({ size: "24px", line: "24px", weight: "400" });
      },
      status: "holds",
    },
    {
      id: "Text.nested.size",
      says: "a Text with no size inside another takes the outer one's size, and one with a size keeps its own",
      about: "prop size",
      fixture: fixture("Text", { size: "xl" }, [unbuilt("Text", { span: true }, content)]),
      assert: ({ root }) => {
        const inner = root.querySelector("span");
        if (inner === null) throw new Error("the fixture renders no inner Text");
        expect(computed(inner, "font-size"), "font size").toBe("20px");
        expect(computed(inner, "line-height"), "line height").toBe("28px");
      },
      status: "holds",
    },
    {
      id: "Text.color.parent",
      says: "the text takes the colour of its parent",
      about: "every part",
      fixture: unbuilt("Box", { c: salmon }, [unbuilt("Text", {}, content)]),
      assert: ({ root }) => {
        const inner = root.querySelector("p");
        if (inner === null) throw new Error("the fixture renders no Text");
        expect(computed(inner, "color"), "color").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Text.truncate.value",
      says: 'truncate="start" writes data-truncate="start", "end" and true write "end", and false or nothing writes none',
      about: "prop truncate",
      fixture: text(),
      assert: ({ root, update }) => {
        const written = [undefined, "start", "end", true, false].map((truncate) => {
          update({ truncate });
          return root.getAttribute("data-truncate");
        });
        expect(written, "data-truncate").toEqual([null, "start", "end", "end", null]);
      },
      status: "holds",
    },
    {
      id: "Text.truncate.one-line",
      says: "truncate keeps text wider than its box on one line, hides what does not fit and ends it with an ellipsis",
      about: "prop truncate",
      fixture: text({ w: 100 }, long),
      assert: ({ root, update }) => {
        const wrapped = root.getBoundingClientRect().height;
        expect(wrapped, "height with no truncate").toBeGreaterThan(24);
        update({ truncate: true });
        expect(root.getBoundingClientRect().height, "height").toBe(24);
        expect(root.scrollWidth, "the text's width").toBeGreaterThan(root.clientWidth);
        expect(computed(root, "overflow-x"), "overflow").toBe("hidden");
        expect(computed(root, "text-overflow"), "text-overflow").toBe("ellipsis");
        expect(computed(root, "direction"), "direction").toBe("ltr");
      },
      status: "holds",
    },
    {
      id: "Text.truncate.start",
      says: 'truncate="start" sets the direction against the page\'s and aligns the text to its end, so the start is cut, in both writing directions',
      about: "prop truncate",
      fixture: text({ truncate: "start" }),
      assert: ({ root, update }) => {
        const drawn = () => [computed(root, "direction"), computed(root, "text-align")];
        expect(drawn(), "on a left to right page").toEqual(["rtl", "end"]);
        update({ dir: "rtl" });
        expect(drawn(), "on right to left text").toEqual(["ltr", "start"]);
      },
      status: "holds",
    },
    {
      id: "Text.truncate.nearest-dir",
      says: 'truncate="start" cuts by the nearest dir="rtl" or dir="ltr" at or around the text, up to a right to left part inside a left to right part of a right to left page, whatever the language, and passes over dir="auto"',
      about: "prop truncate",
      fixture: unbuilt(
        "Box",
        {},
        directions.map(({ around }) =>
          around.reduceRight<AnyNode>(
            (inner, props) => unbuilt("Box", props, [inner]),
            unbuilt("Text", { truncate: "start" }, content),
          ),
        ),
      ),
      assert: ({ root }) => {
        const texts = [...root.querySelectorAll<HTMLElement>("[data-truncate]")];
        const drawn = texts.map((text) => [
          computed(text, "direction"),
          computed(text, "text-align"),
        ]);
        expect(drawn).toEqual(
          directions.map(({ page }) => (page === "rtl" ? ["ltr", "start"] : ["rtl", "end"])),
        );
      },
      status: "holds",
    },
    {
      id: "Text.line-clamp.lines",
      says: "lineClamp cuts the text after that many lines with an ellipsis, with data-line-clamp, and nothing cuts it when it is taken away",
      about: "prop lineClamp",
      fixture: text({ w: 100, lineClamp: 2 }, long),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-line-clamp"), "data-line-clamp").toBe(true);
        expect(computed(root, "--text-line-clamp"), "--text-line-clamp").toBe("2");
        expect(root.getBoundingClientRect().height, "height of two lines").toBe(48);
        expect(computed(root, "text-overflow"), "text-overflow").toBe("ellipsis");
        update({ lineClamp: undefined });
        expect(root.hasAttribute("data-line-clamp"), "data-line-clamp unset").toBe(false);
        expect(root.getBoundingClientRect().height, "height unclamped").toBeGreaterThan(48);
      },
      status: "holds",
    },
    {
      id: "Text.line-clamp.variable",
      says: "vars given --text-line-clamp sets the number of lines a clamped Text shows",
      about: "variable --text-line-clamp",
      fixture: unbuilt(
        "Text",
        { w: 100, lineClamp: 2, vars: () => ({ root: { "--text-line-clamp": "1" } }) },
        long,
      ),
      assert: ({ root }) => {
        expect(root.getBoundingClientRect().height, "height of one line").toBe(24);
      },
      status: "holds",
    },
    {
      id: "Text.inline.line-height",
      says: "inline writes data-inline and sets the line height to the font size, over the one of size, and inline={false} does neither",
      about: "prop inline",
      fixture: text({ inline: true, size: "xl" }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-inline"), "data-inline").toBe(true);
        expect(type(root), "inline").toEqual({ size: "20px", line: "20px", weight: "400" });
        update({ inline: false });
        expect(root.hasAttribute("data-inline"), "data-inline for false").toBe(false);
        expect(computed(root, "line-height"), "line-height for false").toBe("28px");
      },
      status: "holds",
    },
    {
      id: "Text.inherit.parent",
      says: "inherit writes data-inherit and takes the parent's font size, weight, line height and family, over size, and inherit={false} does neither",
      about: "prop inherit",
      fixture: unbuilt("Box", { fz: 30, fw: 700, lh: "45px", ff: "Georgia" }, [
        unbuilt("Text", { inherit: true, size: "xs", component: "strong" }, content),
        unbuilt("Text", { inherit: false, component: "em" }, content),
      ]),
      assert: ({ root }) => {
        const [taking, own] = ["strong", "em"].map((tag) => root.querySelector<HTMLElement>(tag));
        if (!taking || !own) throw new Error("the fixture renders two Texts");
        expect(taking.hasAttribute("data-inherit"), "data-inherit").toBe(true);
        expect(type(taking), "inherit").toEqual({ size: "30px", line: "45px", weight: "700" });
        expect(computed(taking, "font-family"), "font-family").toBe("Georgia");
        expect(own.hasAttribute("data-inherit"), "data-inherit for false").toBe(false);
        expect(type(own), "inherit={false}").toEqual({ size: "16px", line: "24px", weight: "400" });
      },
      status: "holds",
    },
    {
      id: "Text.inherit.inline",
      says: "inherit beside inline keeps the line height at the font size",
      about: "prop inline",
      fixture: text({ inherit: true, inline: true }),
      assert: ({ root }) => {
        expect(computed(root, "line-height"), "line-height").toBe(computed(root, "font-size"));
      },
      status: "holds",
    },
    {
      id: "Text.gradient.paints",
      says: "variant gradient paints the letters, and not the box, with the colours and angle of gradient",
      about: "prop variant",
      fixture: text({ variant: "gradient", gradient: { from: "#ff0000", to: "#0000ff", deg: 90 } }),
      assert: ({ root }) => {
        expect(computed(root, "background-image"), "background-image").toBe(
          "linear-gradient(90deg, rgb(255, 0, 0) 0%, rgb(0, 0, 255) 100%)",
        );
        expect(computed(root, "background-clip"), "background-clip").toBe("text");
        expect(computed(root, "-webkit-text-fill-color"), "text fill").toBe("rgba(0, 0, 0, 0)");
      },
      status: "holds",
    },
    {
      id: "Text.gradient.theme",
      says: "variant gradient with no gradient takes the theme's defaultGradient",
      about: "prop gradient",
      fixture: {
        ...text({ variant: "gradient" }),
        provider: {
          props: { theme: { defaultGradient: { from: "#ff0000", to: "#0000ff", deg: 10 } } },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "background-image"), "background-image").toBe(
          "linear-gradient(10deg, rgb(255, 0, 0) 0%, rgb(0, 0, 255) 100%)",
        );
      },
      status: "holds",
    },
    {
      id: "Text.gradient.ignored",
      says: "gradient does nothing when variant is not gradient",
      about: "variable --text-gradient",
      fixture: text({ gradient: { from: "#ff0000", to: "#0000ff" } }),
      assert: ({ root }) => {
        expect(computed(root, "--text-gradient"), "--text-gradient").toBe("");
        expect(computed(root, "background-image"), "background-image").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Text.text-wrap.value",
      says: "textWrap sets the root's text-wrap for each of its values, the text wraps without it, and it wraps in an engine that lacks the value",
      about: "prop textWrap",
      fixture: text(),
      assert: ({ root, update }) => {
        expect(computed(root, "text-wrap-mode"), "no textWrap").toBe("wrap");
        for (const textWrap of ["wrap", "nowrap", "balance", "pretty", "stable"]) {
          update({ textWrap });
          expect(computed(root, "--text-text-wrap"), textWrap).toBe(textWrap);
          expect(computed(root, "text-wrap"), textWrap).toBe(
            CSS.supports("text-wrap", textWrap) ? textWrap : "wrap",
          );
        }
      },
      status: "holds",
    },
    {
      id: "Text.text-wrap.variable",
      says: "vars given --text-text-wrap sets the root's text-wrap",
      about: "variable --text-text-wrap",
      fixture: unbuilt(
        "Text",
        { vars: () => ({ root: { "--text-text-wrap": "balance" } }) },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "text-wrap"), "text-wrap").toBe("balance");
      },
      status: "holds",
    },
    {
      id: "Text.layout.border-box",
      says: "the padding of the root counts inside the width it is given",
      about: "every part",
      fixture: text({ w: 200, p: 12 }),
      assert: ({ root }) => {
        expect(root.getBoundingClientRect().width, "width").toBe(200);
      },
      status: "holds",
    },
    {
      id: "Text.layout.unstyled",
      says: "unstyled gives a plain p in the font of its parent, and keeps its stable class and data attributes",
      about: "every part",
      fixture: unbuilt("Box", { fz: 30, ff: "Georgia" }, [
        unbuilt("Text", { unstyled: true, truncate: true, size: "xs" }, content),
      ]),
      assert: ({ root }) => {
        const inner = root.querySelector<HTMLElement>("p");
        if (inner === null) throw new Error("the fixture renders no Text");
        expect(computed(inner, "font-size"), "font-size").toBe("30px");
        expect(computed(inner, "font-family"), "font-family").toBe("Georgia");
        expect(computed(inner, "white-space"), "white-space").toBe("normal");
        expect(inner.classList.contains("osechi-Text-root"), "the part's class").toBe(true);
        expect(inner.getAttribute("data-truncate"), "data-truncate").toBe("end");
      },
      status: "holds",
    },
    {
      id: "Text.component.span",
      says: "span renders the root as a span",
      about: "prop span",
      fixture: text({ span: true }),
      assert: ({ root }) => {
        expect(root.localName, "span").toBe("span");
      },
      status: "holds",
    },
    {
      id: "Text.component.over-span",
      says: "a component given beside span wins, from the caller or from the theme",
      about: "prop span",
      fixture: {
        ...unbuilt("Box", {}, [
          unbuilt("Text", { span: true }, content),
          unbuilt("Text", { span: true, component: "div" }, content),
        ]),
        provider: {
          unbuilt: { theme: { components: { Text: { defaultProps: { component: "section" } } } } },
        },
      },
      assert: ({ root }) => {
        const elements = [...root.children].map((element) => element.localName);
        expect(elements, "the theme's component, then the caller's").toEqual(["section", "div"]);
      },
      status: "holds",
    },
    {
      id: "Text.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: fixture("Text", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Text.component.default",
      says: "with no component the root is a p",
      about: "prop component",
      fixture: fixture("Text", {}, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("p");
      },
      status: "holds",
    },
    {
      id: "Text.component.element",
      says: 'component="a" renders the root as a link with the text\'s look and no underline, that keeps the href it is given',
      about: "prop component",
      fixture: unbuilt("Text", { component: "a", href: "#test-link" }, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "href").toBe("#test-link");
        expect(computed(root, "line-height"), "line-height").toBe("24px");
        expect(computed(root, "text-decoration-line"), "text-decoration-line").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Text.focus.ring",
      says: "a Text rendered as a link shows the focus ring on focus from the keyboard, and none without focus or with unstyled",
      about: "prop component",
      fixture: unbuilt("Text", { component: "a", href: "#test-link" }, content),
      assert: ({ root, update }) => {
        const ring = () => [computed(root, "outline-style"), computed(root, "outline-width")];
        expect(computed(root, "outline-style"), "no focus").toBe("none");
        root.focus({ focusVisible: true });
        expect(ring(), "focus").toEqual(["solid", "2px"]);
        update({ unstyled: true });
        expect(ring(), "unstyled").not.toEqual(["solid", "2px"]);
      },
      status: "holds",
    },
    {
      id: "Text.component.function",
      says: "component given a function renders what it returns, given the attributes and class Text puts on its root",
      about: "prop component",
      fixture: unbuilt("Text", {
        component: elementRoot("article"),
        "data-given": "given",
        inline: true,
      }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.hasAttribute("data-inline"), "data-inline").toBe(true);
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "Text.render-root.carries",
      says: "the root renderRoot returns carries the attributes, data-inline and the look Text gives it",
      about: "prop renderRoot",
      fixture: unbuilt(
        "Text",
        { renderRoot: linkRoot, inline: true, "data-given": "given" },
        content,
      ),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("href"), "renderRoot's own href").toBe("#test-link");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.hasAttribute("data-inline"), "data-inline").toBe(true);
        expect(computed(root, "line-height"), "line-height").toBe("16px");
      },
      status: "holds",
    },
    {
      id: "Text.style.over-own",
      says: "style given a font size, weight or line height wins over the root's own",
      about: "every part",
      fixture: fixture(
        "Text",
        { size: "xl", style: { "font-size": "11px", "font-weight": "700", "line-height": "13px" } },
        content,
      ),
      assert: ({ root }) => {
        expect(type(root), "type").toEqual({ size: "11px", line: "13px", weight: "700" });
      },
      status: "holds",
    },
    {
      id: "Text.mod.over-inline",
      says: "mod given a value for inline writes it over the data-inline Text writes for its own inline",
      about: "prop mod",
      fixture: fixture("Text", { inline: true, mod: { inline: "from-the-mod" } }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-inline"), "data-inline").toBe("from-the-mod");
      },
      status: "holds",
    },
  ],
};
