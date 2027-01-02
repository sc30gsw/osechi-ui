import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["target", "children"],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const says = "Skip to the content";

const skipLink = (props: Props = {}) =>
  unbuilt("SkipLink", { target: "spec-content", ...props }, says);

const onAPage = (content: Props = {}, link: Props = {}): Fixture =>
  unbuilt("Box", {}, [
    skipLink(link),
    fixture("Box", { h: 3000 }),
    unbuilt("Box", { id: "spec-content", h: 3000, ...content }, [
      unbuilt("Button", { id: "spec-inside" }, "Inside"),
    ]),
  ]);

function partsOf({ container }: Rendered) {
  const find = (selector: string) => {
    const found = container.querySelector<HTMLElement>(selector);
    if (found === null) throw new Error(`The page holds no ${selector}.`);
    return found;
  };
  return { link: find("a"), content: find("#spec-content"), inside: find("#spec-inside") };
}

function leftToTheBrowser(element: HTMLElement, modifiers: MouseEventInit = {}): boolean {
  let isLeft: boolean | undefined;
  const hold = (event: MouseEvent) => {
    isLeft = !event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener("click", hold, { once: true });
  element.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, ...modifiers }),
  );
  if (isLeft === undefined) throw new Error("The click did not reach the window.");
  return isLeft;
}

const isInSight = (element: HTMLElement) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
};

export const skipLinkSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "SkipLink",
      reference,
      fixture: skipLink,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("SkipLink", skipLink),
    {
      id: "SkipLink.target.address",
      says: "the root is a link to the element that target names, which works before the page runs, and it follows target",
      about: "prop target",
      fixture: skipLink(),
      assert: ({ root, update }) => {
        expect(root.localName, "tag").toBe("a");
        expect(root.getAttribute("href"), "address").toBe("#spec-content");
        expect(root.hasAttribute("target"), "a target attribute").toBe(false);
        update({ target: "spec-other" });
        expect(root.getAttribute("href"), "address after").toBe("#spec-other");
      },
      status: "holds",
    },
    {
      id: "SkipLink.children.text",
      says: "children are what the link says",
      about: "prop children",
      fixture: skipLink(),
      assert: ({ root }) => {
        expect(root.textContent, "text").toBe(says);
      },
      status: "holds",
    },
    {
      id: "SkipLink.sight.until-focus",
      says: "the link is out of sight and out of the flow until it takes the focus, and goes out of sight again after",
      about: "part root",
      fixture: onAPage({}, { style: { transition: "none" } }),
      assert: (rendered) => {
        const { link, inside } = partsOf(rendered);
        const page = rendered.root.getBoundingClientRect();
        expect(isInSight(link), "before the focus").toBe(false);
        expect(computed(link, "clip-path"), "what shows before").toBe("inset(50%)");
        expect(rendered.root.scrollHeight, "height of the page").toBe(6000);
        link.focus();
        expect(isInSight(link), "with the focus").toBe(true);
        expect(rendered.root.getBoundingClientRect(), "the page around it").toEqual(page);
        inside.focus({ preventScroll: true });
        expect(isInSight(link), "after the focus").toBe(false);
        expect(computed(link, "clip-path"), "what shows after").toBe("inset(50%)");
      },
      status: "holds",
    },
    {
      id: "SkipLink.sight.corner",
      says: "with the focus it is 16 pixels from the top and from the left of the window",
      about: "part root",
      fixture: skipLink({ style: { transition: "none" } }),
      assert: ({ root }) => {
        root.focus();
        const { top, left } = root.getBoundingClientRect();
        expect([top, left], "top and left").toEqual([16, 16]);
      },
      status: "holds",
    },
    {
      id: "SkipLink.sight.corner-right-to-left",
      says: "in a page written right to left it is 16 pixels from the top and from the right",
      about: "part root",
      fixture: { ...skipLink({ style: { transition: "none" } }), pageDir: "rtl" },
      assert: ({ root }) => {
        root.focus();
        const { top, right } = root.getBoundingClientRect();
        expect(top, "top").toBe(16);
        expect(document.documentElement.clientWidth - right, "right").toBe(16);
      },
      status: "holds",
    },
    {
      id: "SkipLink.press.focus",
      says: "a press gives the focus to the target and scrolls to its start, and the address of the page stays as it is",
      about: "prop target",
      fixture: onAPage(),
      assert: (rendered) => {
        const { link, content } = partsOf(rendered);
        const address = window.location.href;
        try {
          expect(leftToTheBrowser(link), "left to the browser").toBe(false);
          expect(document.activeElement, "focus").toBe(content);
          expect(Math.round(content.getBoundingClientRect().top), "top of the target").toBe(0);
          expect(window.location.href, "address").toBe(address);
        } finally {
          window.scrollTo(0, 0);
        }
      },
      status: "holds",
    },
    {
      id: "SkipLink.press.borrowed-tabindex",
      says: "a target that cannot take the focus gets a tabindex of -1 and no outline until the focus leaves it, and then is as it was",
      about: "prop target",
      fixture: onAPage({ style: { "--spec-line": "1px solid red", outline: "var(--spec-line)" } }),
      assert: (rendered) => {
        const { link, content, inside } = partsOf(rendered);
        const before = content.getAttribute("style");
        try {
          leftToTheBrowser(link);
          expect(content.getAttribute("tabindex"), "tabindex").toBe("-1");
          expect(computed(content, "outline-style"), "outline").toBe("none");
          content.dispatchEvent(new FocusEvent("blur"));
          expect(document.activeElement, "focus once the window lost it").toBe(content);
          expect(content.getAttribute("tabindex"), "tabindex then").toBe("-1");
          inside.focus();
          expect(content.hasAttribute("tabindex"), "tabindex after").toBe(false);
          expect(content.getAttribute("style"), "style after").toBe(before);
        } finally {
          window.scrollTo(0, 0);
        }
      },
      status: "holds",
    },
    {
      id: "SkipLink.press.own-tabindex",
      says: "a target that takes the focus by itself keeps its tabindex and its outline",
      about: "prop target",
      fixture: onAPage({ tabindex: 0, style: { outline: "1px solid red" } }),
      assert: (rendered) => {
        const { link, content, inside } = partsOf(rendered);
        try {
          leftToTheBrowser(link);
          expect(document.activeElement, "focus").toBe(content);
          expect(computed(content, "outline-style"), "outline").toBe("solid");
          inside.focus();
          expect(content.getAttribute("tabindex"), "tabindex after").toBe("0");
        } finally {
          window.scrollTo(0, 0);
        }
      },
      status: "holds",
    },
    {
      id: "SkipLink.press.passed-on",
      says: "a target that passes the focus on to what is in it keeps its tabindex",
      about: "prop target",
      fixture: onAPage({
        tabindex: 0,
        onFocus: () => document.querySelector<HTMLElement>("#spec-inside")?.focus(),
      }),
      assert: (rendered) => {
        const { link, content, inside } = partsOf(rendered);
        try {
          expect(leftToTheBrowser(link), "left to the browser").toBe(false);
          expect(document.activeElement, "focus").toBe(inside);
          expect(content.getAttribute("tabindex"), "tabindex").toBe("0");
        } finally {
          window.scrollTo(0, 0);
        }
      },
      status: "holds",
    },
    {
      id: "SkipLink.press.not-shown",
      says: "a target that is not shown keeps its tabindex and its style, and the press is left to the browser",
      about: "prop target",
      fixture: onAPage({ tabindex: 0, style: { display: "none" } }),
      assert: (rendered) => {
        const { link, content } = partsOf(rendered);
        const before = content.getAttribute("style");
        expect(leftToTheBrowser(link), "left to the browser").toBe(true);
        expect(content.getAttribute("tabindex"), "tabindex").toBe("0");
        expect(content.getAttribute("style"), "style").toBe(before);
      },
      status: "holds",
    },
    {
      id: "SkipLink.press.left-alone",
      says: "a press with a modifier key, which opens the link elsewhere, and a press with no such target are left to the browser",
      about: "prop target",
      fixture: onAPage(),
      assert: (rendered) => {
        const { link, content } = partsOf(rendered);
        for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
          expect(leftToTheBrowser(link, { [key]: true }), key).toBe(true);
        }
        content.id = "spec-gone";
        expect(leftToTheBrowser(link), "no such target").toBe(true);
        expect(document.activeElement, "focus").not.toBe(content);
      },
      status: "holds",
    },
    (() => {
      let heard = 0;
      return {
        id: "SkipLink.press.prevented",
        says: "onClick runs first, and its preventDefault keeps the focus where it is",
        about: "every part",
        fixture: onAPage(
          {},
          {
            onClick: (event: Event) => {
              heard += 1;
              event.preventDefault();
            },
          },
        ),
        assert: (rendered) => {
          const { link, content } = partsOf(rendered);
          leftToTheBrowser(link);
          expect(heard, "calls of onClick").toBe(1);
          expect(document.activeElement, "focus").not.toBe(content);
        },
        status: "holds",
      };
    })(),
  ],
};
