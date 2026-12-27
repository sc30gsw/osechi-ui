import { expect, vi } from "vite-plus/test";
import { computed, detachedElement, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, PropsOf, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "target",
    "parent",
    "transitionDuration",
    "displayAfterTransitionEnd",
    "onTransitionStart",
    "onTransitionEnd",
  ],
  parts: ["root"],
  variables: ["--transition-duration"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { olive } = testColours;
const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const elsewhere = () => ({ target: detachedElement(), parent: detachedElement() });

const given = (props: Props) => unbuilt("FloatingIndicator", { ...elsewhere(), ...props });

const indicator = (props: Partial<PropsOf<"FloatingIndicator">> = {}) =>
  fixture("FloatingIndicator", { ...elsewhere(), ...props });

const calls: string[] = [];

type Around = Pick<Rendered, "root" | "container" | "update">;

function targetsIn({ container, update }: Around, style = "") {
  container.style.cssText = `position: relative; width: 400px; padding: 10px; ${style}`;
  const [first, second] = [90, 150].map((width) => {
    const target = document.createElement("button");
    target.style.cssText = `display: block; width: ${width}px; height: ${width / 2}px; margin: 5px 20px; border: 3px solid;`;
    container.append(target);
    return target;
  });
  update({ target: first, parent: container });
  return { first, second };
}

const boxOf = (element: HTMLElement) => {
  const { top, left, width, height } = element.getBoundingClientRect();
  return { top, left, width, height };
};

const nearly = ({ top, left, width, height }: ReturnType<typeof boxOf>) => ({
  top: expect.closeTo(top, 1),
  left: expect.closeTo(left, 1),
  width: expect.closeTo(width, 1),
  height: expect.closeTo(height, 1),
});

const layouts = [
  ["borders", "border: 7px solid;", "the borders of the parent and the target left out"],
  ["scale", "transform: scale(0.5, 0.8);", "in a parent that a transform scales"],
  [
    "scroll",
    "overflow: auto; height: 60px; width: 100px; direction: ltr;",
    "in a parent that is scrolled",
  ],
  ["rtl", "direction: rtl; border-right: 9px solid;", "in a parent written from right to left"],
  [
    "rtl-scroll",
    "direction: rtl; overflow: auto; height: 60px; width: 100px;",
    "in a scrolled parent written from right to left",
  ],
] as const;

export const floatingIndicatorSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "FloatingIndicator",
      reference,
      fixture: given,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("FloatingIndicator", given),
    {
      id: "FloatingIndicator.root.element",
      says: 'the root is a div that assistive technology skips, by an aria-hidden of "true" that a given one replaces',
      about: "part root",
      fixture: indicator(),
      assert: ({ root, update }) => {
        expect(root.localName, "element").toBe("div");
        expect(root.getAttribute("aria-hidden"), "aria-hidden").toBe("true");
        update({ "aria-hidden": "false" });
        expect(root.getAttribute("aria-hidden"), "a given one").toBe("false");
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.root.children",
      says: "children render inside the root",
      about: "part root",
      fixture: fixture("FloatingIndicator", elsewhere(), "Chosen"),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe("Chosen");
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.target.box",
      says: "the root lies over the target, at its size, and has data-initialized",
      about: "prop target",
      fixture: indicator(),
      assert: (rendered) => {
        const { first } = targetsIn(rendered);
        expect(boxOf(rendered.root), "the box").toEqual(nearly(boxOf(first)));
        expect(rendered.root.hasAttribute("data-initialized"), "data-initialized").toBe(true);
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.target.not-drawn",
      says: "over a target that is not drawn the root is not visible and has no data-initialized",
      about: "prop target",
      fixture: indicator(),
      assert: ({ root }) => {
        expect(getComputedStyle(root).visibility, "visibility").toBe("hidden");
        expect(root.hasAttribute("data-initialized"), "data-initialized").toBe(false);
      },
      status: "holds",
    },
    ...layouts.map(([name, style, says]): FunctionSpec<typeof reference>["entries"][number] => ({
      id: `FloatingIndicator.parent.${name}`,
      says: `the root lies over the target, ${says}`,
      about: "prop parent",
      fixture: indicator({ transitionDuration: 0 }),
      assert: (rendered) => {
        const { second } = targetsIn(rendered, style);
        rendered.container.scrollTo(rendered.container.style.direction === "rtl" ? -15 : 15, 25);
        rendered.update({ target: second });
        expect(boxOf(rendered.root), "the box").toEqual(nearly(boxOf(second)));
      },
      status: "holds",
    })),
    {
      id: "FloatingIndicator.root.press",
      says: "a press on the root reaches the target under it",
      about: "part root",
      fixture: indicator(),
      assert: (rendered) => {
        const { first } = targetsIn(rendered);
        const { left, top, width, height } = boxOf(rendered.root);
        expect(document.elementFromPoint(left + width / 2, top + height / 2), "pressed").toBe(
          first,
        );
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.root.place-wins",
      says: "a caller's transform, width and height give way to the place of the target",
      about: "part root",
      fixture: indicator({
        style: { transform: "none", width: "1px" },
        styles: { root: { height: "1px" } },
      }),
      assert: (rendered) => {
        const { first } = targetsIn(rendered);
        expect(boxOf(rendered.root), "the box").toEqual(nearly(boxOf(first)));
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.root.display",
      says: "display as a flex, a grid or a block box keeps the root over its target",
      about: "part root",
      fixture: indicator(),
      assert: (rendered) => {
        const { first } = targetsIn(rendered);
        for (const display of ["flex", "grid", "block"]) {
          rendered.update({ display });
          expect(getComputedStyle(rendered.root).display, "display").toBe(display);
          expect(boxOf(rendered.root), display).toEqual(nearly(boxOf(first)));
        }
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.transition.duration",
      says: "a slide takes 150 milliseconds, or transitionDuration: a number of milliseconds, 0 included, or a CSS time, and an empty one counts as not given",
      about: "prop transitionDuration",
      fixture: indicator(),
      assert: ({ root, update }) => {
        const duration = () => getComputedStyle(root).transitionDuration;
        expect(duration(), "not given").toBe("0.15s");
        update({ transitionDuration: 400 });
        expect(computed(root, "--transition-duration"), "variable").toBe("400ms");
        expect(duration(), "400").toBe("0.4s");
        update({ transitionDuration: "2s" });
        expect(duration(), "2s").toBe("2s");
        update({ transitionDuration: 0 });
        expect(duration(), "0").toBe("0s");
        update({ transitionDuration: "" });
        expect(duration(), "empty").toBe("0.15s");
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.variables.transition-duration",
      says: "--transition-duration given in the root's style is the duration of a slide",
      about: "variable --transition-duration",
      fixture: indicator({ style: { "--transition-duration": "0.7s" } }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).transitionDuration, "duration").toBe("0.7s");
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.transition.reduced-motion",
      says: "the root jumps to another target for a user who asks for reduced motion, whatever transitionDuration says",
      about: "prop transitionDuration",
      fixture: indicator({ transitionDuration: 60_000 }),
      media: { reducedMotion: true },
      assert: (rendered) => {
        const { second } = targetsIn(rendered);
        rendered.update({ target: second });
        expect(boxOf(rendered.root), "the box").toEqual(nearly(boxOf(second)));
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.display-after.hidden",
      says: "displayAfterTransitionEnd hides the root, with data-hidden and over a display prop, until a transition of the parent has ended",
      about: "prop displayAfterTransitionEnd",
      fixture: indicator({ displayAfterTransitionEnd: true, display: "flex" }),
      assert: (rendered) => {
        const { root, container } = rendered;
        const { first } = targetsIn(rendered);
        expect(root.hasAttribute("data-hidden"), "data-hidden").toBe(true);
        expect(getComputedStyle(root).display, "display").toBe("none");
        first.dispatchEvent(new TransitionEvent("transitionend", { bubbles: true }));
        rendered.update({});
        expect(root.hasAttribute("data-hidden"), "a transition inside the parent").toBe(true);
        container.dispatchEvent(new TransitionEvent("transitionend", { bubbles: true }));
        rendered.update({});
        expect(root.hasAttribute("data-hidden"), "after its transition").toBe(false);
        expect(boxOf(root), "the box").toEqual(nearly(boxOf(first)));
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.display-after.not-given",
      says: "without displayAfterTransitionEnd the root has no data-hidden",
      about: "prop displayAfterTransitionEnd",
      fixture: indicator(),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-hidden"), "not given").toBe(false);
        update({ displayAfterTransitionEnd: false });
        expect(root.hasAttribute("data-hidden"), "false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.display-after.reduced-motion",
      says: "displayAfterTransitionEnd hides nothing for a user who asks for reduced motion, since no transition may come",
      about: "prop displayAfterTransitionEnd",
      fixture: indicator({ displayAfterTransitionEnd: true }),
      media: { reducedMotion: true },
      assert: ({ root }) => {
        expect(root.hasAttribute("data-hidden"), "data-hidden").toBe(false);
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.transition.start",
      says: "onTransitionStart is called once as the root starts to slide to another target, and not as it first takes a place",
      about: "prop onTransitionStart",
      fixture: indicator({ onTransitionStart: () => calls.push("start") }),
      assert: (rendered) => {
        calls.length = 0;
        const { second } = targetsIn(rendered);
        expect(calls, "the first place").toEqual([]);
        rendered.update({ target: second });
        expect(calls, "another target").toEqual(["start"]);
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.transition.end",
      says: "onTransitionEnd is called once, when the slide has ended",
      about: "prop onTransitionEnd",
      fixture: indicator({ transitionDuration: 50, onTransitionEnd: () => calls.push("end") }),
      assert: async (rendered) => {
        calls.length = 0;
        const { second } = targetsIn(rendered);
        rendered.update({ target: second });
        expect(calls, "at the start").toEqual([]);
        await vi.waitFor(() => expect(calls, "after the slide").toEqual(["end"]));
        expect(boxOf(rendered.root), "the box").toEqual(nearly(boxOf(second)));
      },
      status: "holds",
    },
    {
      id: "FloatingIndicator.unstyled.keeps",
      says: "unstyled drops the position and keeps the size, the stable class, data-initialized and what the caller paints",
      about: "every part",
      fixture: indicator({ unstyled: true, style: { background: olive } }),
      assert: (rendered) => {
        const { root, classOf } = rendered;
        const { first } = targetsIn(rendered);
        const style = getComputedStyle(root);
        expect(style.position, "position").toBe("static");
        expect(style.width, "width").toBe(`${boxOf(first).width}px`);
        expect(style.backgroundColor, "background").toBe(olive);
        expect(root.classList.contains(classOf({ part: "root" })), "the class").toBe(true);
        expect(root.hasAttribute("data-initialized"), "data-initialized").toBe(true);
      },
      status: "holds",
    },
  ],
};
