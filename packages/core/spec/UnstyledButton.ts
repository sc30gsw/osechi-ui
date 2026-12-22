import { expect } from "vite-plus/test";
import {
  breakpointPixels,
  classNames,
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
  type Props,
  type Reference,
} from "#/spec/format.ts";
import { sharedSuite, stylePropEntries } from "#/spec/shared.ts";

const reference = {
  props: [
    "component",
    "renderRoot",
    "unstyled",
    "vars",
    "mod",
    "class",
    "style",
    "ref",
    "hiddenFrom",
    "visibleFrom",
    "lightHidden",
    "darkHidden",
  ],
  parts: ["root"],
  variables: [],
  exports: [],
} as const satisfies Reference;

type UnstyledButtonEntry = FunctionEntry<typeof reference>;

const label = "Action";

const { salmon, olive } = testColours;

function elementRoot(tag: "article" | "button") {
  return ({ class: given, ...props }: Props): HTMLElement => {
    const element = document.createElement(tag);
    element.classList.add(...classNames(given));
    for (const [name, value] of Object.entries(props)) {
      if (typeof value === "string") element.setAttribute(name, value);
    }
    return element;
  };
}

const resetProperties = [
  "background-color",
  "border-top-style",
  "border-top-width",
  "font-size",
  "padding-top",
  "padding-left",
] as const;

const resetOf = (element: HTMLElement) =>
  Object.fromEntries(resetProperties.map((property) => [property, computed(element, property)]));

function submitsOnClick(container: HTMLElement, root: HTMLElement): boolean {
  const form = document.createElement("form");
  let submitted = false;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitted = true;
  });
  container.replaceWith(form);
  form.append(container);
  root.click();
  form.replaceWith(container);
  return submitted;
}

export const unstyledButtonSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "UnstyledButton",
      reference,
      fixture: (props) => unbuilt("UnstyledButton", props, label),
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "holds",
        size: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        renderRoot: "holds",
        "static classes": "holds",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    {
      id: "UnstyledButton.reset.look",
      says: "the root has no background, border or padding, a 16px start-aligned label with no decoration, and the text colour around it",
      about: "every part",
      fixture: fixture("UnstyledButton", {}, label),
      assert: ({ root, container }) => {
        container.style.color = salmon;
        expect(resetOf(root), "the reset").toEqual({
          "background-color": "rgba(0, 0, 0, 0)",
          "border-top-style": "none",
          "border-top-width": "0px",
          "font-size": "16px",
          "padding-top": "0px",
          "padding-left": "0px",
        });
        expect(computed(root, "text-align"), "text-align").toBe("start");
        expect(computed(root, "text-decoration-line"), "text-decoration").toBe("none");
        expect(computed(root, "color"), "the colour around it").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.reset.font",
      says: "the root takes the font family, weight, style, caps and line height of the text around it, at its own 16px size",
      about: "every part",
      fixture: fixture("UnstyledButton", {}, label),
      assert: ({ root, container }) => {
        container.style.font = "italic small-caps 700 20px/2 Georgia";
        expect(
          [
            "font-family",
            "font-weight",
            "font-style",
            "font-variant-caps",
            "line-height",
            "font-size",
          ].map((property) => computed(root, property)),
          "the font around it",
        ).toEqual(["Georgia", "700", "italic", "small-caps", "32px", "16px"]);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.reset.box-sizing",
      says: "a root that is no native button counts its padding inside its width, as a native button does",
      about: "prop component",
      fixture: unbuilt(
        "UnstyledButton",
        { component: "a", display: "block", w: 200, p: 10 },
        label,
      ),
      assert: ({ root }) => expect(root.offsetWidth, "the width").toBe(200),
      status: "holds",
    },
    {
      id: "UnstyledButton.reset.unstyled",
      says: "unstyled drops the reset, the root then looking as the browser's own button, and keeps its stable class and type",
      about: "prop unstyled",
      fixture: fixture("UnstyledButton", { unstyled: true }, label),
      assert: ({ root, container, classOf, update }) => {
        const native = document.createElement("button");
        container.append(native);
        const browserLook = resetOf(native);
        native.remove();
        expect(resetOf(root), "unstyled").toEqual(browserLook);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(root.getAttribute("type"), "type").toBe("button");
        update({ unstyled: false });
        expect(computed(root, "background-color"), "unstyled={false}").toBe("rgba(0, 0, 0, 0)");
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.component.default",
      says: 'with no props the root is a native button with type="button"',
      about: "prop component",
      fixture: fixture("UnstyledButton", {}, label),
      assert: ({ root }) => {
        expect(root.localName, "root tag").toBe("button");
        expect(root.getAttribute("type"), "default button type").toBe("button");
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.type.given",
      says: 'type="submit" and type="reset" override the default button type, and type undefined keeps it',
      about: "prop component",
      fixture: fixture("UnstyledButton", { type: "submit" }, label),
      assert: ({ root, update }) => {
        expect(root.getAttribute("type"), "submit type").toBe("submit");
        update({ type: "reset" });
        expect(root.getAttribute("type"), "reset type").toBe("reset");
        update({ type: undefined });
        expect(root.getAttribute("type"), "undefined type").toBe("button");
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.type.in-a-form",
      says: 'a click inside a form does not submit it, and with type="submit" it does',
      about: "prop component",
      fixture: fixture("UnstyledButton", {}, label),
      assert: ({ root, container, update }) => {
        expect(submitsOnClick(container, root), "submits with no type").toBe(false);
        update({ type: "submit" });
        expect(submitsOnClick(container, root), 'submits with type="submit"').toBe(true);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.component.element",
      says: 'component="a" renders an anchor with the reset, no type attribute and the href it is given',
      about: "prop component",
      fixture: unbuilt("UnstyledButton", { component: "a", href: "#action" }, label),
      assert: ({ root }) => {
        expect(root.localName, "anchor tag").toBe("a");
        expect(root.hasAttribute("type"), "no type on anchor").toBe(false);
        expect(root.getAttribute("href"), "href").toBe("#action");
        expect(computed(root, "text-decoration-line"), "the reset on an anchor").toBe("none");
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.component.function",
      says: "component given a function renders what it returns, given the attributes and class UnstyledButton puts on its root, and no type",
      about: "prop component",
      fixture: unbuilt("UnstyledButton", {
        component: elementRoot("article"),
        "data-given": "given",
      }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.hasAttribute("type"), "no type on a function component").toBe(false);
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.render-root.carries",
      says: "renderRoot renders the returned element with the root's attributes, mod and style",
      about: "prop renderRoot",
      fixture: unbuilt(
        "UnstyledButton",
        {
          renderRoot: linkRoot,
          mod: "active",
          "data-given": "yes",
          style: { color: salmon },
        },
        label,
      ),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot tag").toBe("a");
        expect(root.hasAttribute("type"), "no default type on renderRoot").toBe(false);
        expect(root.getAttribute("href"), "renderRoot href").toBe("#test-link");
        expect(root.getAttribute("data-given"), "given attribute").toBe("yes");
        expect(root.hasAttribute("data-active"), "mod attribute").toBe(true);
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.render-root.type",
      says: 'a button that renderRoot returns with the props it is given has type="button", as with no renderRoot',
      about: "prop renderRoot",
      fixture: unbuilt("UnstyledButton", { renderRoot: elementRoot("button") }),
      assert: ({ root }) => {
        expect(root.getAttribute("type"), "type under renderRoot").toBe("button");
      },
      status: {
        until: "UnstyledButton 1",
        fails: "type under renderRoot: expected null to be 'button'",
      },
    },
    (() => {
      const calls: string[] = [];
      return {
        id: "UnstyledButton.events.handlers",
        says: "onFocus, onClick and onBlur are each called once as the root takes focus, is clicked and loses focus",
        about: "every part",
        fixture: fixture(
          "UnstyledButton",
          {
            onFocus: () => calls.push("focus"),
            onClick: () => calls.push("click"),
            onBlur: () => calls.push("blur"),
          },
          label,
        ),
        assert: ({ root }) => {
          calls.length = 0;
          root.focus();
          root.click();
          root.blur();
          expect(calls, "calls").toEqual(["focus", "click", "blur"]);
        },
        status: "holds",
      } satisfies UnstyledButtonEntry;
    })(),
    {
      id: "UnstyledButton.accessibility.axe",
      says: "a root named by aria-label and one named by its text have no accessibility violation",
      about: "every part",
      fixture: unbuilt("UnstyledButton", { "aria-label": "test" }),
      assert: async ({ update, axe }) => {
        expect(await axe(), "named by aria-label").toEqual([]);
        update({ "aria-label": undefined, children: "test" });
        expect(await axe(), "named by its text").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: fixture("UnstyledButton", {}, label),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(label);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("UnstyledButton", { class: "spec-consumer" }, label),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.root.others",
      says: "an attribute UnstyledButton does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("UnstyledButton", { "data-given": "given", "aria-label": "label" }, label),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.root.id",
      says: 'id="spec-button" lands on the root',
      about: "every part",
      fixture: fixture("UnstyledButton", { id: "spec-button" }, label),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-button");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "UnstyledButton.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: unbuilt("UnstyledButton", { ref: (element: unknown) => (given = element) }, label),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies UnstyledButtonEntry;
    })(),
    {
      id: "UnstyledButton.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: fixture("UnstyledButton", { style: { color: salmon } }, label),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: unbuilt(
        "UnstyledButton",
        {
          style: [
            (theme: unknown) => ({
              color: olive,
              "border-top-color": theme === undefined ? "" : olive,
            }),
            () => ({ color: salmon }),
          ],
        },
        label,
      ),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.borderTopColor, "the first function, given the theme").toBe(olive);
        expect(style.color, "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: fixture("UnstyledButton", {}, label),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ hiddenFrom: name });
          await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(true));
          await atWidth(width - 1, () =>
            expect(computed(root, "display"), `${name} below ${width}px`).toBe("inline-block"),
          );
        }
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below, for each of xs to xl",
      about: "prop visibleFrom",
      fixture: fixture("UnstyledButton", {}, label),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ visibleFrom: name });
          await atWidth(width, () =>
            expect(computed(root, "display"), `${name} at ${width}px`).toBe("inline-block"),
          );
          await atWidth(width - 1, () =>
            expect(hidden(root), `${name} below ${width}px`).toBe(true),
          );
        }
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and lightHidden={false} and darkHidden show it",
      about: "prop lightHidden",
      fixture: {
        ...fixture("UnstyledButton", { lightHidden: true }, label),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(computed(root, "display"), "lightHidden={false}").toBe("inline-block");
        update({ lightHidden: undefined, darkHidden: true });
        expect(computed(root, "display"), "darkHidden").toBe("inline-block");
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and darkHidden={false} and lightHidden show it",
      about: "prop darkHidden",
      fixture: {
        ...fixture("UnstyledButton", { darkHidden: true }, label),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(computed(root, "display"), "darkHidden={false}").toBe("inline-block");
        update({ darkHidden: undefined, lightHidden: true });
        expect(computed(root, "display"), "lightHidden").toBe("inline-block");
      },
      status: "holds",
    },
    ...stylePropEntries<typeof reference>("UnstyledButton", fixture("UnstyledButton", {}, label)),
    {
      id: "UnstyledButton.mod.string",
      says: 'mod="test" writes data-test on the root',
      about: "prop mod",
      fixture: fixture("UnstyledButton", { mod: "test" }, label),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      about: "prop mod",
      fixture: fixture("UnstyledButton", { mod: { test: true, test2: false } }, label),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.classes.object",
      says: "classes given { root } puts that class on the root",
      about: "every part",
      fixture: unbuilt("UnstyledButton", { classes: { root: "test-root" } }, label),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's reset",
      about: "every part",
      fixture: unbuilt(
        "UnstyledButton",
        { styles: { root: { "font-size": "17px", "text-align": "end" } } },
        label,
      ),
      assert: ({ root }) => {
        expect(computed(root, "font-size"), "styles.root").toBe("17px");
        expect(computed(root, "text-align"), "styles.root over the reset").toBe("end");
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.vars.function",
      says: "vars given a function puts the custom properties it returns for the root on the root",
      about: "prop vars",
      fixture: unbuilt(
        "UnstyledButton",
        { vars: () => ({ root: { "--spec-button": "3px" } }) },
        label,
      ),
      assert: ({ root }) => {
        expect(computed(root, "--spec-button"), "vars").toBe("3px");
      },
      status: "holds",
    },
    {
      id: "UnstyledButton.theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      about: "every part",
      fixture: {
        ...unbuilt("UnstyledButton", { "data-test": salmon }, label),
        provider: {
          unbuilt: {
            theme: {
              components: {
                UnstyledButton: {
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
