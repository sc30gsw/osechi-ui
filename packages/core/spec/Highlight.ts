import { expect } from "vite-plus/test";
import { computed, fixture, painted, testColours, unbuilt } from "#/spec/fixtures.ts";
import {
  type FunctionSpec,
  linkRoot,
  type Props,
  type PropsOf,
  type Reference,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "accentInsensitive",
    "caseInsensitive",
    "color",
    "component",
    "gradient",
    "highlight",
    "highlightStyles",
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
    "wholeWord",
  ],
  parts: ["root"],
  variables: [],
  exports: [],
} as const satisfies Reference;

const content = "Content";

const { salmon } = testColours;

const textRoot = "osechi-Text-root";
const ownRoot = "osechi-Highlight-root";

const long = "Some text that is far too long for a narrow box ".repeat(4);

const highlight = (props: PropsOf<"Highlight">, children: string) =>
  unbuilt("Highlight", { ...props, children });

const given = (props: Props, children = content) =>
  unbuilt("Highlight", { highlight: "ten", children, ...props });

const marksIn = (root: HTMLElement) => [...root.querySelectorAll("mark")];

const marked = (root: HTMLElement) => marksIn(root).map((mark) => mark.textContent);

const markIn = (root: HTMLElement) => {
  const [mark] = marksIn(root);
  if (mark === undefined) throw new Error("the fixture renders no mark");
  return mark;
};

const inBox = (root: HTMLElement) => {
  const inner = root.querySelector<HTMLElement>(`.${ownRoot}`);
  if (inner === null) throw new Error("the fixture renders no Highlight");
  return inner;
};

const type = (root: HTMLElement) => ({
  size: computed(root, "font-size"),
  line: computed(root, "line-height"),
  weight: computed(root, "font-weight"),
});

export const highlightSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Highlight",
      reference,
      fixture: (props) => given(props),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Highlight", (props) => given(props)),
    {
      id: "Highlight.highlight.string",
      says: "every place a string is in the text is a mark, a match in another case included, and the text stays whole",
      about: "prop highlight",
      fixture: highlight({ highlight: "he" }, "Hello, the hen"),
      assert: ({ root }) => {
        expect(marked(root), "marks").toEqual(["He", "he", "he"]);
        expect(root.textContent, "text").toBe("Hello, the hen");
        expect(root.localName, "root").toBe("p");
      },
      status: "holds",
    },
    {
      id: "Highlight.highlight.between",
      says: "the text between two marks is in a span, and two marks that touch stay two",
      about: "prop highlight",
      fixture: highlight({ highlight: "na" }, "banana!"),
      assert: ({ root }) => {
        const pieces = [...root.children].map((piece) => [piece.localName, piece.textContent]);
        expect(pieces, "pieces").toEqual([
          ["span", "ba"],
          ["mark", "na"],
          ["mark", "na"],
          ["span", "!"],
        ]);
      },
      status: "holds",
    },
    {
      id: "Highlight.highlight.data",
      says: "each mark holds its text in data-highlight",
      about: "prop highlight",
      fixture: highlight({ highlight: "test" }, "Test this test"),
      assert: ({ root }) => {
        expect(marksIn(root).map((mark) => mark.getAttribute("data-highlight"))).toEqual([
          "Test",
          "test",
        ]);
      },
      status: "holds",
    },
    {
      id: "Highlight.highlight.list",
      says: "a list marks each of its strings, the longest one where several match, in any order",
      about: "prop highlight",
      fixture: highlight({ highlight: ["test", "testing", "this"] }, "Testing this test"),
      assert: ({ root, update }) => {
        expect(marked(root), "short one first").toEqual(["Testing", "this", "test"]);
        update({ highlight: ["testing", "this", "test"] });
        expect(marked(root), "long one first").toEqual(["Testing", "this", "test"]);
      },
      status: "holds",
    },
    {
      id: "Highlight.highlight.blank",
      says: "an empty string, spaces, an empty list and a list of blanks mark nothing and show the text",
      about: "prop highlight",
      fixture: highlight({ highlight: "" }, "Some text"),
      assert: ({ root, update }) => {
        for (const blank of ["", "  ", [], ["", " "], [{ text: " " }]]) {
          update({ highlight: blank });
          expect(marked(root), JSON.stringify(blank)).toEqual([]);
          expect(root.textContent, JSON.stringify(blank)).toBe("Some text");
        }
        update({ highlight: ["", " text "] });
        expect(marked(root), "a blank beside a string with spaces around it").toEqual(["text"]);
      },
      status: "holds",
    },
    {
      id: "Highlight.highlight.symbols",
      says: "a string with symbols of a regular expression is found as it is written",
      about: "prop highlight",
      fixture: highlight({ highlight: "(a+b)*" }, "aab (a+b)* [c] $1.00 1x00"),
      assert: ({ root, update }) => {
        expect(marked(root)).toEqual(["(a+b)*"]);
        update({ highlight: ["[c]", "$1.00"] });
        expect(marked(root)).toEqual(["[c]", "$1.00"]);
      },
      status: "holds",
    },
    {
      id: "Highlight.highlight.changes",
      says: "a new highlight and a new text show at once, and a mark that stays keeps its element",
      about: "prop highlight",
      fixture: highlight({ highlight: "sweet" }, "sweet rolled omelette"),
      assert: ({ root, update }) => {
        const before = markIn(root);
        update({ highlight: "sweet r" });
        expect(marked(root), "a longer term").toEqual(["sweet r"]);
        expect(markIn(root), "the element").toBe(before);
        update({ children: "black beans", highlight: "bean" });
        expect(marked(root), "another text").toEqual(["bean"]);
        expect(root.textContent, "text").toBe("black beans");
      },
      status: "holds",
    },
    {
      id: "Highlight.color.default",
      says: "a mark has the colour of a Mark with no color, and color gives every mark another",
      about: "prop color",
      fixture: unbuilt("Box", {}, [
        highlight({ highlight: "one" }, "one"),
        highlight({ highlight: "two", color: "teal" }, "two"),
        fixture("Mark", {}, "yellow"),
        fixture("Mark", { color: "teal" }, "teal"),
      ]),
      assert: ({ root }) => {
        const [plain, teal, yellowMark, tealMark] = marksIn(root).map((mark) =>
          computed(mark, "background-color"),
        );
        expect(plain, "no color").toBe(yellowMark);
        expect(teal, "teal").toBe(tealMark);
        expect(plain, "the two").not.toBe(teal);
      },
      status: "holds",
    },
    {
      id: "Highlight.color.term",
      says: "a term's color is the one of its marks, in any case and with any accent, over color, which a term with none or an empty one takes",
      about: "prop highlight",
      fixture: highlight(
        {
          highlight: [
            { text: " cafe ", color: "#000080" },
            { text: "tea" },
            { text: "milk", color: "" as never },
          ],
          color: "#008000",
        },
        "Café, CAFE, tea, milk",
      ),
      assert: ({ root, container }) => {
        const colours = marksIn(root).map((mark) => computed(mark, "background-color"));
        const [navy, green] = ["#000080", "#008000"].map((colour) => painted(container, colour));
        expect(marked(root)).toEqual(["Café", "CAFE", "tea", "milk"]);
        expect(colours).toEqual([navy, navy, green, green]);
      },
      status: "holds",
    },
    {
      id: "Highlight.color.repeated",
      says: "of two terms with the same text the last with a color gives it",
      about: "prop highlight",
      fixture: highlight(
        {
          highlight: [
            { text: "tea", color: "#008000" },
            { text: "TEA", color: "#000080" },
            { text: "tea" },
          ],
        },
        "tea",
      ),
      assert: ({ root, container }) => {
        expect(computed(markIn(root), "background-color")).toBe(painted(container, "#000080"));
      },
      status: "holds",
    },
    {
      id: "Highlight.highlight-styles.forms",
      says: "highlightStyles given an object or a function of the theme styles every mark, over the mark's own look, and leaves the root alone",
      about: "prop highlightStyles",
      fixture: {
        ...highlight(
          { highlight: "e", highlightStyles: { "font-weight": "700", "background-color": "red" } },
          "test me",
        ),
        provider: { props: { theme: { white: salmon } } },
      },
      assert: ({ root, update, container }) => {
        for (const mark of marksIn(root)) {
          expect(computed(mark, "font-weight"), "font-weight").toBe("700");
          expect(computed(mark, "background-color"), "background").toBe(painted(container, "red"));
        }
        expect(computed(root, "font-weight"), "root").toBe("400");
        update({ highlightStyles: (theme: Props) => ({ color: theme.white }) });
        expect(computed(markIn(root), "color"), "the theme's white").toBe(salmon);
        expect(computed(markIn(root), "font-weight"), "the object is gone").toBe("400");
      },
      status: "holds",
    },
    {
      id: "Highlight.whole-word.edges",
      says: "wholeWord marks a match only with no letter, digit, underscore or vowel sign beside it",
      about: "prop wholeWord",
      fixture: highlight({ highlight: "the" }, "the theme is there, the_end, (the) the2"),
      assert: ({ root, update }) => {
        expect(marked(root), "not given").toHaveLength(6);
        update({ wholeWord: true });
        expect(marked(root), "true").toEqual(["the", "the"]);
        update({ children: "किताब", highlight: "ताब" });
        expect(marked(root), "a vowel sign").toEqual([]);
        update({ children: "test testing tested", highlight: ["test", "testing"] });
        expect(marked(root), "a list").toEqual(["test", "testing"]);
      },
      status: "holds",
    },
    {
      id: "Highlight.case-insensitive.off",
      says: "caseInsensitive={false} marks only the same case",
      about: "prop caseInsensitive",
      fixture: highlight({ highlight: "hello", caseInsensitive: false }, "Hello HELLO hello"),
      assert: ({ root, update }) => {
        expect(marked(root), "false").toEqual(["hello"]);
        update({ caseInsensitive: true });
        expect(marked(root), "true").toEqual(["Hello", "HELLO", "hello"]);
      },
      status: "holds",
    },
    {
      id: "Highlight.accent-insensitive.off",
      says: "a match may differ in its accents, and accentInsensitive={false} marks only the same ones",
      about: "prop accentInsensitive",
      fixture: highlight({ highlight: "cafe" }, "café cafe CAFÉ"),
      assert: ({ root, update }) => {
        expect(marked(root), "not given").toEqual(["café", "cafe", "CAFÉ"]);
        update({ highlight: "café" });
        expect(marked(root), "an accent in highlight").toEqual(["café", "cafe", "CAFÉ"]);
        update({ accentInsensitive: false });
        expect(marked(root), "false").toEqual(["café", "CAFÉ"]);
      },
      status: "holds",
    },
    {
      id: "Highlight.accent-insensitive.characters",
      says: "a syllable is found whole, a vowel sign counts as part of the word, and a mark takes in the accent it ignores",
      about: "prop accentInsensitive",
      fixture: highlight({ highlight: "사" }, "사과 산"),
      assert: ({ root, update }) => {
        expect(marked(root), "a syllable").toEqual(["사"]);
        for (const [text, term, marks] of [
          ["कमल की किताब", "की", ["की"]],
          ["바난 바나", "바나", ["바나"]],
          ["हिंदी", "हिदी", []],
          ["cafe\u0301 x", "cafe", ["cafe\u0301"]],
        ] as const) {
          update({ children: text, highlight: term });
          expect(marked(root), `${term} in ${text}`).toEqual(marks);
          expect(root.textContent, "text").toBe(text);
        }
      },
      status: "holds",
    },
    {
      id: "Highlight.children.none",
      says: "a Highlight whose text is undefined or null renders its element with no text, and one whose text is the number 0 renders 0",
      about: "every part",
      fixture: unbuilt("Highlight", { highlight: "ten", children: undefined }),
      assert: ({ root, update }) => {
        expect([root.localName, root.textContent], "undefined").toEqual(["p", ""]);
        update({ children: null });
        expect(root.textContent, "null").toBe("");
        update({ children: 0 });
        expect(root.textContent, "0").toBe("0");
      },
      status: "holds",
    },
    {
      id: "Highlight.marks.no-style",
      says: "the style of a mark holds only the custom properties of Mark, until highlightStyles gives one",
      about: "prop highlightStyles",
      fixture: highlight({ highlight: "text" }, "Some text"),
      assert: ({ root }) => {
        const own = [...markIn(root).style].filter((name) => !name.startsWith("--"));
        expect(own).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Highlight.gradient.readable",
      says: "variant gradient paints the letters around the marks, and the text of a mark keeps its own colour",
      about: "prop variant",
      fixture: highlight(
        {
          highlight: "text",
          variant: "gradient",
          gradient: { from: "#ff0000", to: "#0000ff", deg: 90 },
        },
        "Some text",
      ),
      assert: ({ root }) => {
        expect(computed(root, "background-image"), "background-image").toBe(
          "linear-gradient(90deg, rgb(255, 0, 0) 0%, rgb(0, 0, 255) 100%)",
        );
        expect(computed(root, "-webkit-text-fill-color"), "around").toBe("rgba(0, 0, 0, 0)");
        const mark = markIn(root);
        expect(computed(mark, "-webkit-text-fill-color"), "the mark").toBe(computed(mark, "color"));
      },
      status: "holds",
    },
    {
      id: "Highlight.gradient.ignored",
      says: "gradient does nothing when variant is not gradient",
      about: "prop gradient",
      fixture: highlight({ highlight: "text", gradient: { from: "red", to: "blue" } }, "Some text"),
      assert: ({ root }) => {
        expect(computed(root, "background-image"), "background-image").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Highlight.size.scale",
      says: "the text and its marks take the md steps of the font-size and line-height scales, and the steps of size",
      about: "prop size",
      fixture: highlight({ highlight: "text" }, "Some text"),
      assert: ({ root, update }) => {
        expect(type(root), "not given").toEqual({ size: "16px", line: "24px", weight: "400" });
        update({ size: "xl" });
        expect(type(root), "xl").toEqual({ size: "20px", line: "28px", weight: "400" });
        expect(root.getAttribute("data-size"), "data-size").toBe("xl");
        expect(computed(markIn(root), "font-size"), "mark").toBe("20px");
      },
      status: "holds",
    },
    {
      id: "Highlight.inherit.parent",
      says: "inherit takes the parent's font size, weight and line height",
      about: "prop inherit",
      fixture: unbuilt("Box", { fz: 30, fw: 700, lh: "45px" }, [given({ inherit: true })]),
      assert: ({ root }) => {
        const inner = inBox(root);
        expect(inner.hasAttribute("data-inherit"), "data-inherit").toBe(true);
        expect(type(inner), "type").toEqual({ size: "30px", line: "45px", weight: "700" });
      },
      status: "holds",
    },
    {
      id: "Highlight.inline.line-height",
      says: "inline sets the line height to the font size",
      about: "prop inline",
      fixture: highlight({ highlight: "text", inline: true }, "Some text"),
      assert: ({ root, update }) => {
        expect(computed(root, "line-height"), "true").toBe("16px");
        update({ inline: false });
        expect(computed(root, "line-height"), "false").toBe("24px");
      },
      status: "holds",
    },
    {
      id: "Highlight.line-clamp.lines",
      says: "lineClamp cuts the text after that many lines, marks included",
      about: "prop lineClamp",
      fixture: highlight({ highlight: "text", w: 100, lineClamp: 2 }, long),
      assert: ({ root, update }) => {
        expect(root.getBoundingClientRect().height, "two lines").toBe(48);
        update({ lineClamp: undefined });
        expect(root.getBoundingClientRect().height, "every line").toBeGreaterThan(48);
      },
      status: "holds",
    },
    {
      id: "Highlight.truncate.value",
      says: 'truncate keeps the text on one line, with data-truncate="end" for true and "start" for "start"',
      about: "prop truncate",
      fixture: highlight({ highlight: "text", w: 100, truncate: true }, long),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-truncate"), "true").toBe("end");
        expect(root.getBoundingClientRect().height, "height").toBe(24);
        update({ truncate: "start" });
        expect(root.getAttribute("data-truncate"), "start").toBe("start");
      },
      status: "holds",
    },
    {
      id: "Highlight.text-wrap.value",
      says: "textWrap sets how the text wraps",
      about: "prop textWrap",
      fixture: highlight({ highlight: "text", textWrap: "nowrap" }, "Some text"),
      assert: ({ root }) => {
        expect(computed(root, "text-wrap"), "text-wrap").toBe("nowrap");
      },
      status: "holds",
    },
    {
      id: "Highlight.span.root",
      says: "span renders the root as a span, and component wins over it",
      about: "prop span",
      fixture: given({ span: true }),
      assert: ({ root }) => {
        expect(root.localName, "span").toBe("span");
        expect(marked(root), "marks").toEqual(["ten"]);
      },
      status: "holds",
    },
    {
      id: "Highlight.component.element",
      says: "component renders the root as that element, which keeps the marks and the attributes given",
      about: "prop component",
      fixture: given({ component: "a", href: "#test-link" }),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "href").toBe("#test-link");
        expect(marked(root), "marks").toEqual(["ten"]);
      },
      status: "holds",
    },
    {
      id: "Highlight.render-root.carries",
      says: "the root renderRoot returns holds the marks and the attributes given",
      about: "prop renderRoot",
      fixture: given({ renderRoot: linkRoot, "data-given": "given" }),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(marked(root), "marks").toEqual(["ten"]);
      },
      status: "holds",
    },
    {
      id: "Highlight.layout.unstyled",
      says: "unstyled takes the look of the root and of the marks away, and keeps the marks and the stable classes",
      about: "every part",
      fixture: unbuilt("Box", { fz: 30 }, [given({ unstyled: true, color: "teal" })]),
      assert: ({ root, container }) => {
        const inner = inBox(root);
        const plain = document.createElement("mark");
        container.append(plain);
        expect(computed(inner, "font-size"), "font-size").toBe("30px");
        expect(computed(markIn(inner), "background-color"), "background").toBe(
          computed(plain, "background-color"),
        );
        plain.remove();
        expect([...inner.classList], "classes").toEqual([textRoot, ownRoot]);
      },
      status: "holds",
    },
    {
      id: "Highlight.theme.text-and-mark",
      says: "a theme's entries for Text and Mark reach the root and the marks, and its defaultProps for Highlight set how it finds",
      about: "every part",
      fixture: {
        ...highlight({ highlight: "Text" }, "Some text, Text"),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Text: { classes: { root: "from-text" } },
                Mark: { classes: { root: "from-mark" } },
                Highlight: { defaultProps: { caseInsensitive: false } },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.classList.contains("from-text"), "Text").toBe(true);
        expect(markIn(root).classList.contains("from-mark"), "Mark").toBe(true);
        expect(marked(root), "marks").toEqual(["Text"]);
      },
      status: "holds",
    },
  ],
};
