import { expect } from "vite-plus/test";
import { computed, elementRoot, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import { type FunctionSpec, linkRoot, type PropsOf, type Reference } from "#/spec/format.ts";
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
    "textWrap",
    "truncate",
    "underline",
    "variant",
  ],
  parts: ["root"],
  variables: [],
  exports: [],
} as const satisfies Reference;

const content = "Content";

const { salmon } = testColours;

const long = "Some text that is far too long for a narrow box ".repeat(4);

const link = (props: PropsOf<"Link"> = {}, children = content) =>
  fixture("Link", { href: "#test-link", ...props }, children);

const type = (root: HTMLElement) => ({
  size: computed(root, "font-size"),
  line: computed(root, "line-height"),
  weight: computed(root, "font-weight"),
});

const linkIn = (root: HTMLElement) => {
  const inner = root.querySelector("a");
  if (inner === null) throw new Error("the fixture renders no Link");
  return inner;
};

const drawnRoot = (classOfInner: string) => {
  const drawn = document.getElementById("drawn");
  if (drawn === null) throw new Error("the fixture renders no Text on a component");
  expect(drawn.classList.contains(classOfInner), classOfInner).toBe(true);
  return drawn;
};

const underlines = [
  ["always", "underline"],
  ["hover", "none"],
  ["not-hover", "underline"],
  ["never", "none"],
] as const;

export const linkSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Link",
      reference,
      fixture: (props) => unbuilt("Link", props, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Link", (props) =>
      unbuilt("Link", { underline: "never", ...props }, content),
    ),
    {
      id: "Link.underline.data",
      says: "underline writes its value in data-underline, and always when it is not given",
      about: "prop underline",
      fixture: link(),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-underline"), "not given").toBe("always");
        for (const [underline] of underlines) {
          update({ underline });
          expect(root.getAttribute("data-underline"), underline).toBe(underline);
        }
      },
      status: "holds",
      decision: "Q80",
    },
    {
      id: "Link.underline.rest",
      says: "with no pointer on it the link is underlined for always and not-hover, and not for hover and never",
      about: "prop underline",
      fixture: link(),
      assert: ({ root, update }) => {
        for (const [underline, line] of underlines) {
          update({ underline });
          expect(computed(root, "text-decoration-line"), underline).toBe(line);
        }
      },
      status: "holds",
    },
    {
      id: "Link.underline.theme",
      says: "a theme's defaultProps set underline for a link that gives none",
      about: "prop underline",
      fixture: {
        ...link(),
        provider: {
          unbuilt: { theme: { components: { Link: { defaultProps: { underline: "never" } } } } },
        },
      },
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-underline"), "the theme's").toBe("never");
        update({ underline: "hover" });
        expect(root.getAttribute("data-underline"), "the caller's").toBe("hover");
      },
      status: "holds",
    },
    {
      id: "Link.underline.gradient",
      says: "the gradient variant has no underline for every value of underline",
      about: "prop variant",
      fixture: link({ variant: "gradient" }),
      assert: ({ root, update }) => {
        for (const [underline] of underlines) {
          update({ underline });
          expect(computed(root, "text-decoration-line"), underline).toBe("none");
        }
      },
      status: "holds",
    },
    {
      id: "Link.underline.none",
      says: "underline={false}, which the types refuse, takes the line away and keeps the rest of the look",
      about: "prop underline",
      fixture: link(),
      assert: ({ root, update }) => {
        const kept = ["color", "cursor", "display", "font-weight", "border-top-left-radius"];
        const look = () => kept.map((property) => computed(root, property));
        const before = look();
        update({ underline: false });
        expect(root.hasAttribute("data-underline"), "data-underline").toBe(false);
        expect(computed(root, "text-decoration-line"), "text-decoration-line").toBe("none");
        expect(look(), kept.join(", ")).toEqual(before);
      },
      status: "holds",
    },
    {
      id: "Link.look.own",
      says: "a Text given data-underline by mod keeps the look of a text, since the look of a link is Link's own",
      about: "every part",
      fixture: fixture("Text", {}, content),
      assert: ({ root, update }) => {
        const given = ["display", "font-weight", "cursor", "text-decoration-line"];
        const look = () => given.map((property) => computed(root, property));
        const before = look();
        for (const underline of [true, "always"]) {
          update({ mod: { underline } });
          expect(root.hasAttribute("data-underline"), "data-underline").toBe(true);
          expect(look(), `${underline}`).toEqual(before);
        }
      },
      status: "holds",
    },
    {
      id: "Link.gradient.paints",
      says: "variant gradient paints the letters with the colours and angle of gradient",
      about: "prop gradient",
      fixture: link({
        variant: "gradient",
        gradient: { from: "#ff0000", to: "#0000ff", deg: 90 },
      }),
      assert: ({ root }) => {
        expect(computed(root, "background-image"), "background-image").toBe(
          "linear-gradient(90deg, rgb(255, 0, 0) 0%, rgb(0, 0, 255) 100%)",
        );
        expect(computed(root, "background-clip"), "background-clip").toBe("text");
      },
      status: "holds",
    },
    {
      id: "Link.gradient.ignored",
      says: "gradient does nothing when variant is not gradient",
      about: "prop gradient",
      fixture: link({ gradient: { from: "#ff0000", to: "#0000ff" } }),
      assert: ({ root }) => {
        expect(computed(root, "--text-gradient"), "--text-gradient").toBe("");
        expect(computed(root, "background-image"), "background-image").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Link.color.own",
      says: "the link has its own colour, not the one of its parent, and c sets another",
      about: "every part",
      fixture: unbuilt("Box", { c: salmon }, [
        unbuilt("Link", {}, content),
        unbuilt("Link", { component: "b", c: salmon }, content),
      ]),
      assert: ({ root }) => {
        expect(computed(linkIn(root), "color"), "color").not.toBe(salmon);
        const given = root.querySelector("b");
        expect(given && computed(given, "color"), "c").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Link.layout.inline",
      says: "the link runs inside the lines of the text around it, and a long one wraps with them",
      about: "every part",
      fixture: unbuilt("Text", { w: 200 }, [unbuilt("Link", {}, long)]),
      assert: ({ root }) => {
        const inner = linkIn(root);
        expect(computed(inner, "display"), "display").toBe("inline");
        expect(inner.getClientRects().length, "lines").toBeGreaterThan(1);
      },
      status: "holds",
    },
    {
      id: "Link.size.default",
      says: "with no size the link takes the md steps of the font-size and line-height scales, at weight 500",
      about: "prop size",
      fixture: link(),
      assert: ({ root }) => {
        expect(type(root), "type").toEqual({ size: "16px", line: "24px", weight: "500" });
      },
      status: "holds",
    },
    {
      id: "Link.size.scale",
      says: "size given a step takes that step of both scales and writes data-size, and a number gives a length and writes none",
      about: "prop size",
      fixture: link({ size: "xs" }),
      assert: ({ root, update }) => {
        expect(type(root), "xs").toEqual({ size: "12px", line: "16px", weight: "500" });
        expect(root.getAttribute("data-size"), "data-size").toBe("xs");
        update({ size: 20 });
        expect(type(root), "20").toEqual({ size: "20px", line: "20px", weight: "500" });
        expect(root.hasAttribute("data-size"), "data-size for a number").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Link.size.nested",
      says: "a link with no size inside a Text takes the size and line height of the Text",
      about: "prop size",
      fixture: unbuilt("Text", { size: "xl" }, [unbuilt("Link", {}, content)]),
      assert: ({ root }) => {
        expect(type(linkIn(root)), "type").toEqual({ size: "20px", line: "28px", weight: "500" });
      },
      status: "holds",
    },
    {
      id: "Link.inherit.parent",
      says: "inherit writes data-inherit and takes the parent's font size, weight, line height and family",
      about: "prop inherit",
      fixture: unbuilt("Box", { fz: 30, fw: 700, lh: "45px", ff: "Georgia" }, [
        unbuilt("Link", { inherit: true, size: "xs" }, content),
      ]),
      assert: ({ root }) => {
        const inner = linkIn(root);
        expect(inner.hasAttribute("data-inherit"), "data-inherit").toBe(true);
        expect(type(inner), "type").toEqual({ size: "30px", line: "45px", weight: "700" });
        expect(computed(inner, "font-family"), "font-family").toBe("Georgia");
      },
      status: "holds",
    },
    {
      id: "Link.inline.line-height",
      says: "inline writes data-inline and sets the line height to the font size, and inline={false} does neither",
      about: "prop inline",
      fixture: link({ inline: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-inline"), "data-inline").toBe(true);
        expect(computed(root, "line-height"), "line-height").toBe("16px");
        update({ inline: false });
        expect(root.hasAttribute("data-inline"), "data-inline for false").toBe(false);
        expect(computed(root, "line-height"), "line-height for false").toBe("24px");
      },
      status: "holds",
    },
    {
      id: "Link.truncate.value",
      says: 'truncate="start" writes data-truncate="start", "end" and true write "end", false writes none, and a cut link stays on one line',
      about: "prop truncate",
      fixture: link({ display: "block", w: 100 }, long),
      assert: ({ root, update }) => {
        const written = ["start", "end", true, false].map((truncate) => {
          update({ truncate });
          return root.getAttribute("data-truncate");
        });
        expect(written, "data-truncate").toEqual(["start", "end", "end", null]);
        expect(root.getBoundingClientRect().height, "height with no cut").toBeGreaterThan(24);
        update({ truncate: true });
        expect(root.getBoundingClientRect().height, "height of a cut link").toBe(24);
        expect(computed(root, "text-overflow"), "text-overflow").toBe("ellipsis");
      },
      status: "holds",
    },
    {
      id: "Link.line-clamp.lines",
      says: "lineClamp cuts the link after that many lines, with data-line-clamp, and the link runs in the text again when it is taken away",
      about: "prop lineClamp",
      fixture: link({ w: 100, lineClamp: 2 }, long),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-line-clamp"), "data-line-clamp").toBe(true);
        expect(computed(root, "--text-line-clamp"), "--text-line-clamp").toBe("2");
        expect(root.getBoundingClientRect().height, "height of two lines").toBe(48);
        update({ lineClamp: undefined });
        expect(root.hasAttribute("data-line-clamp"), "data-line-clamp unset").toBe(false);
        expect(computed(root, "display"), "display").toBe("inline");
      },
      status: "holds",
    },
    {
      id: "Link.text-wrap.value",
      says: "textWrap sets the link's text-wrap for each of its values, and the text wraps in an engine that lacks the value",
      about: "prop textWrap",
      fixture: link(),
      assert: ({ root, update }) => {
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
      id: "Link.vars.line-clamp",
      says: "vars given --text-line-clamp sets the number of lines a clamped link shows",
      about: "prop lineClamp",
      fixture: unbuilt(
        "Link",
        { w: 100, lineClamp: 2, vars: () => ({ root: { "--text-line-clamp": "1" } }) },
        long,
      ),
      assert: ({ root }) => {
        expect(root.getBoundingClientRect().height, "height of one line").toBe(24);
      },
      status: "holds",
    },
    {
      id: "Link.vars.text-wrap",
      says: "vars given --text-text-wrap sets the link's text-wrap",
      about: "prop textWrap",
      fixture: unbuilt(
        "Link",
        { vars: () => ({ root: { "--text-text-wrap": "balance" } }) },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "text-wrap"), "text-wrap").toBe("balance");
      },
      status: "holds",
    },
    {
      id: "Link.layout.unstyled",
      says: "unstyled gives the browser's own link in the font of its parent, and keeps the stable classes and data-underline",
      about: "every part",
      fixture: unbuilt("Box", { fz: 30, ff: "Georgia" }, [
        unbuilt("Link", { unstyled: true, href: "#test-link", underline: "never" }, content),
      ]),
      assert: ({ root }) => {
        const inner = linkIn(root);
        expect(computed(inner, "font-size"), "font-size").toBe("30px");
        expect(computed(inner, "font-weight"), "font-weight").toBe("400");
        expect(computed(inner, "text-decoration-line"), "text-decoration-line").toBe("underline");
        expect(inner.getAttribute("data-underline"), "data-underline").toBe("never");
        expect([...inner.classList], "classes").toEqual(["osechi-Text-root", "osechi-Link-root"]);
      },
      status: "holds",
    },
    {
      id: "Link.theme.text",
      says: "a theme's entry for Text reaches a link too: its class, and its defaultProps under the ones of Link",
      about: "every part",
      fixture: {
        ...link(),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Text: {
                  defaultProps: { size: "xl", component: "div" },
                  classes: { root: "from-text" },
                },
                Link: { classes: { root: "from-link" } },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.localName, "element").toBe("a");
        expect(computed(root, "font-size"), "font-size").toBe("20px");
        for (const name of ["osechi-Text-root", "osechi-Link-root", "from-text", "from-link"]) {
          expect(root.classList.contains(name), name).toBe(true);
        }
      },
      status: "holds",
    },
    {
      id: "Link.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: link(),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Link.component.default",
      says: "with no component the root is an a that keeps the attributes of a link",
      about: "prop component",
      fixture: link({ target: "_blank", rel: "noreferrer" }),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        const given = ["href", "target", "rel"].map((name) => root.getAttribute(name));
        expect(given, "href, target and rel").toEqual(["#test-link", "_blank", "noreferrer"]);
      },
      status: "holds",
    },
    {
      id: "Link.component.element",
      says: 'component="button" renders the root as a button with the look of a link and none of a button',
      about: "prop component",
      fixture: unbuilt("Link", { component: "button", type: "button" }, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("button");
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(type(root), "type").toEqual({ size: "16px", line: "24px", weight: "500" });
        expect(computed(root, "background-color"), "background").toBe("rgba(0, 0, 0, 0)");
        expect(computed(root, "border-top-width"), "border").toBe("0px");
        expect(computed(root, "padding-left"), "padding").toBe("0px");
        expect(computed(root, "text-decoration-line"), "underline").toBe("underline");
      },
      status: "holds",
    },
    {
      id: "Link.component.of-text",
      says: "a Text given Link as its component keeps the underline and the weight of a link",
      about: "every part",
      fixture: unbuilt("Text", {}, content),
      assert: ({ exports, beside }) => {
        beside(
          unbuilt("Text", { component: exports.Link, href: "#test-link", id: "drawn" }, content),
        );
        const drawn = drawnRoot("osechi-Link-root");
        expect(computed(drawn, "text-decoration-line"), "underline").toBe("underline");
        expect(computed(drawn, "font-weight"), "font-weight").toBe("500");
      },
      status: "holds",
    },
    {
      id: "Link.component.text-of-center",
      says: "a Text given Center as its component keeps the layout of a Center",
      about: "every part",
      fixture: unbuilt("Text", {}, content),
      assert: ({ exports, beside }) => {
        beside(unbuilt("Text", { component: exports.Center, id: "drawn" }, content));
        const drawn = drawnRoot("osechi-Center-root");
        expect(computed(drawn, "display"), "display").toBe("flex");
        expect(computed(drawn, "justify-content"), "justify-content").toBe("center");
      },
      status: "holds",
    },
    {
      id: "Link.component.function",
      says: "component given a function renders what it returns, given the attributes and classes Link puts on its root",
      about: "prop component",
      fixture: unbuilt("Link", {
        component: elementRoot("article"),
        "data-given": "given",
        underline: "hover",
      }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.getAttribute("data-underline"), "data-underline").toBe("hover");
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "Link.render-root.carries",
      says: "the root renderRoot returns carries the attributes, data-underline and the look Link gives it",
      about: "prop renderRoot",
      fixture: unbuilt("Link", { renderRoot: linkRoot, "data-given": "given" }, content),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.getAttribute("data-underline"), "data-underline").toBe("always");
        expect(computed(root, "font-weight"), "font-weight").toBe("500");
      },
      status: "holds",
    },
    {
      id: "Link.focus.ring",
      says: "the link shows the focus ring on focus from the keyboard, and none without focus or with unstyled",
      about: "every part",
      fixture: link(),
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
      id: "Link.style.over-own",
      says: "style given a colour, weight or decoration wins over the link's own",
      about: "every part",
      fixture: link({
        style: { color: salmon, "font-weight": "700", "text-decoration-line": "overline" },
      }),
      assert: ({ root }) => {
        const given = ["color", "font-weight", "text-decoration-line"];
        expect(given.map((property) => computed(root, property))).toEqual([
          salmon,
          "700",
          "overline",
        ]);
      },
      status: "holds",
    },
    {
      id: "Link.mod.over-underline",
      says: "mod given a value for underline writes it over the data-underline Link writes",
      about: "prop mod",
      fixture: link({ mod: { underline: "never" } }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-underline"), "data-underline").toBe("never");
        expect(computed(root, "text-decoration-line"), "text-decoration-line").toBe("none");
      },
      status: "holds",
    },
  ],
};
