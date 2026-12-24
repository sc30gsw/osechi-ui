import { expect } from "vite-plus/test";
import {
  elementRoot,
  breakpointPixels,
  computed,
  fixture,
  hidden,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  linkRoot,
  type PropsOf,
  type Reference,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite, stylePropEntries } from "#/spec/shared.ts";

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
    "class",
    "style",
    "ref",
    "hiddenFrom",
    "visibleFrom",
    "lightHidden",
    "darkHidden",
  ],
  parts: ["root"],
  variables: ["--text-fz", "--text-lh", "--text-gradient", "--text-line-clamp", "--text-text-wrap"],
  exports: [],
} as const satisfies Reference;

type TextEntry = FunctionEntry<typeof reference>;

const content = "Content";

const { salmon, olive } = testColours;

const long = "Some text that is far too long for a narrow box ".repeat(4);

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
          expect(computed(root, "--text-fz"), "--text-fz").toBe("1.25rem");
          expect(computed(root, "--text-lh"), "--text-lh").toBe("1.25rem");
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
      says: "textWrap sets the root's text-wrap for each of its values, and the text wraps without it",
      about: "prop textWrap",
      fixture: text(),
      assert: ({ root, update }) => {
        expect(computed(root, "text-wrap-mode"), "no textWrap").toBe("wrap");
        for (const textWrap of ["wrap", "nowrap", "balance", "pretty", "stable"]) {
          update({ textWrap });
          expect(computed(root, "text-wrap"), textWrap).toBe(textWrap);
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
      says: "a component given beside span wins",
      about: "prop span",
      fixture: unbuilt("Text", { span: true, component: "div" }, content),
      assert: ({ root }) => {
        expect(root.localName, "component beside span").toBe("div");
      },
      status: "holds",
    },
    {
      id: "Text.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("Text", { class: "spec-consumer" }, content),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Text.root.others",
      says: "an attribute Text does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("Text", { "data-given": "given", "aria-label": "label" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Text.root.id",
      says: 'id="spec-text" lands on the root',
      about: "every part",
      fixture: fixture("Text", { id: "spec-text" }, content),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-text");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Text.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: unbuilt("Text", { ref: (element: unknown) => (given = element) }, content),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies TextEntry;
    })(),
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
      id: "Text.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: fixture("Text", { style: { color: salmon } }, content),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Text.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: unbuilt(
        "Text",
        {
          style: [
            (theme: unknown) => ({
              color: olive,
              "border-top-color": theme === undefined ? "" : olive,
            }),
            () => ({ color: salmon }),
          ],
        },
        content,
      ),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.borderTopColor, "the first function, given the theme").toBe(olive);
        expect(style.color, "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Text.style.over-own",
      says: "style given a font size, weight or line height wins over the root's own",
      about: "prop style",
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
      id: "Text.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: fixture("Text", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ hiddenFrom: name });
          await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(true));
          await atWidth(width - 1, () =>
            expect(computed(root, "display"), `${name} below ${width}px`).toBe("block"),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Text.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below, for each of xs to xl",
      about: "prop visibleFrom",
      fixture: fixture("Text", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ visibleFrom: name });
          await atWidth(width, () =>
            expect(computed(root, "display"), `${name} at ${width}px`).toBe("block"),
          );
          await atWidth(width - 1, () =>
            expect(hidden(root), `${name} below ${width}px`).toBe(true),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Text.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and lightHidden={false} and darkHidden show it",
      about: "prop lightHidden",
      fixture: {
        ...fixture("Text", { lightHidden: true }, content),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(computed(root, "display"), "lightHidden={false}").toBe("block");
        update({ lightHidden: undefined, darkHidden: true });
        expect(computed(root, "display"), "darkHidden").toBe("block");
      },
      status: "holds",
    },
    {
      id: "Text.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and darkHidden={false} and lightHidden show it",
      about: "prop darkHidden",
      fixture: {
        ...fixture("Text", { darkHidden: true }, content),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(computed(root, "display"), "darkHidden={false}").toBe("block");
        update({ darkHidden: undefined, lightHidden: true });
        expect(computed(root, "display"), "lightHidden").toBe("block");
      },
      status: "holds",
    },
    ...stylePropEntries<typeof reference>("Text", fixture("Text", {}, content)),
    {
      id: "Text.mod.string",
      says: 'mod="test" writes data-test on the root beside data-inline',
      about: "prop mod",
      fixture: fixture("Text", { mod: "test", inline: true }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-inline"), "data-inline").toBe(true);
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
    {
      id: "Text.mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      about: "prop mod",
      fixture: fixture("Text", { mod: { test: true, test2: false } }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Text.classes.object",
      says: "classes given { root } puts that class on the root",
      about: "every part",
      fixture: unbuilt("Text", { classes: { root: "test-root" } }, content),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Text.styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's own",
      about: "every part",
      fixture: unbuilt(
        "Text",
        { styles: { root: { "font-size": "17px", "font-weight": "700" } } },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "font-size"), "styles.root").toBe("17px");
        expect(computed(root, "font-weight"), "styles.root over the root's own").toBe("700");
      },
      status: "holds",
    },
    {
      id: "Text.theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      about: "every part",
      fixture: {
        ...unbuilt("Text", { "data-test": salmon }, content),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Text: {
                  styles: (_theme: unknown, props: Record<string, unknown>) => ({
                    root: { "outline-color": String(props["data-test"]) },
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(getComputedStyle(root).outlineColor, "theme styles").toBe(salmon);
      },
      status: "holds",
    },
  ],
};
