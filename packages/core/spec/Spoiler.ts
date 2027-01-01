import { expect } from "vite-plus/test";
import { computed, drawnUntil, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "maxHeight",
    "showLabel",
    "hideLabel",
    "controlRef",
    "defaultExpanded",
    "expanded",
    "onExpandedChange",
    "transitionDuration",
    "showAriaLabel",
    "hideAriaLabel",
  ],
  parts: ["root", "control", "content"],
  variables: ["--spoiler-transition-duration"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type SpoilerEntry = FunctionEntry<typeof reference>;

const labels = { showLabel: "Show more", hideLabel: "Show less" };

const holding = (height: number, props: Props = {}) =>
  unbuilt("Spoiler", { ...labels, maxHeight: 40, transitionDuration: 0, ...props }, [
    unbuilt("Box", { h: height }, "Content"),
  ]);

const tall = (props: Props = {}) => holding(120, props);

const contentOf = (root: HTMLElement) => {
  const content = root.querySelector<HTMLElement>(".osechi-Spoiler-content");
  if (content === null) throw new Error("the Spoiler renders no content");
  return content;
};

const controlIn = (root: HTMLElement) => root.querySelector("button");

const controlOf = (root: HTMLElement) => {
  const control = controlIn(root);
  if (control === null) throw new Error("the Spoiler shows no control");
  return control;
};

const expandedState = (root: HTMLElement) => controlOf(root).getAttribute("aria-expanded");

const shownHeight = (root: HTMLElement) => contentOf(root).offsetHeight;

const resize = (root: HTMLElement, height: number) => {
  const box = root.querySelector<HTMLElement>(".osechi-Box-root");
  if (box === null) throw new Error("the content holds no Box");
  box.style.height = `${height}px`;
};

export const spoilerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Spoiler",
      reference,
      fixture: tall,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Spoiler", tall),
    {
      id: "Spoiler.max-height.collapsed",
      says: "content taller than maxHeight is cut at that many pixels, and a control after it is drawn; maxHeight is 100 unless given",
      about: "prop maxHeight",
      fixture: tall(),
      assert: ({ root, update }) => {
        expect(shownHeight(root), "cut at 40").toBe(40);
        const content = contentOf(root).getBoundingClientRect();
        expect(controlOf(root).getBoundingClientRect().top, "the control's top").toBe(
          content.bottom,
        );
        expect(root.hasAttribute("data-has-spoiler"), "data-has-spoiler").toBe(true);
        update({ maxHeight: undefined });
        expect(shownHeight(root), "cut at 100").toBe(100);
        update({ maxHeight: 119 });
        expect(controlIn(root), "one pixel short").not.toBeNull();
        update({ maxHeight: 120 });
        expect(controlIn(root), "exactly as tall").toBeNull();
        expect(root.hasAttribute("data-has-spoiler"), "data-has-spoiler").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Spoiler.max-height.content-grows",
      says: "a control comes when the content grows past maxHeight and goes when it fits again, and expanded content follows its new height",
      about: "prop maxHeight",
      fixture: holding(20),
      assert: async ({ root }) => {
        expect(controlIn(root), "content that fits").toBeNull();
        expect(shownHeight(root), "content that fits").toBe(20);
        resize(root, 120);
        await drawnUntil(() => controlIn(root) !== null, "no control for taller content");
        controlOf(root).click();
        await drawnUntil(() => shownHeight(root) === 120, "the content did not expand");
        resize(root, 200);
        await drawnUntil(() => shownHeight(root) === 200, "the content did not follow its height");
        resize(root, 30);
        await drawnUntil(() => controlIn(root) === null, "the control stayed");
      },
      status: "holds",
    },
    (() => {
      const calls: unknown[][] = [];
      return {
        id: "Spoiler.expanded.press",
        says: "a press on the control expands the content and the next one collapses it, each with one call of onExpandedChange, and the control says its state and what it controls",
        about: "prop onExpandedChange",
        fixture: tall({ onExpandedChange: (...given: unknown[]) => calls.push(given) }),
        assert: async ({ root }) => {
          calls.length = 0;
          const control = controlOf(root);
          expect(control.type, "type").toBe("button");
          expect(control.textContent, "label").toBe("Show more");
          expect(expandedState(root), "aria-expanded").toBe("false");
          expect(control.getAttribute("aria-controls"), "aria-controls").toBe(contentOf(root).id);
          control.click();
          await drawnUntil(() => shownHeight(root) === 120, "the content did not expand");
          expect(controlOf(root), "the same button").toBe(control);
          expect(control.textContent, "label").toBe("Show less");
          expect(expandedState(root), "aria-expanded").toBe("true");
          expect(calls, "calls").toEqual([[true]]);
          control.click();
          await drawnUntil(() => shownHeight(root) === 40, "the content did not collapse");
          expect(control.textContent, "label").toBe("Show more");
          expect(calls, "calls").toEqual([[true], [false]]);
        },
        status: "holds",
      } satisfies SpoilerEntry;
    })(),
    {
      id: "Spoiler.expanded.default",
      says: "defaultExpanded shows all the content at first, and a press collapses it; it is off unless given",
      about: "prop defaultExpanded",
      fixture: tall({ defaultExpanded: true }),
      assert: async ({ root }) => {
        expect(shownHeight(root), "all of it").toBe(120);
        expect(controlOf(root).textContent, "label").toBe("Show less");
        controlOf(root).click();
        await drawnUntil(() => shownHeight(root) === 40, "the content did not collapse");
      },
      status: "holds",
    },
    (() => {
      const calls: unknown[] = [];
      return {
        id: "Spoiler.expanded.held",
        says: "with expanded a press only asks through onExpandedChange, and the content follows the app",
        about: "prop expanded",
        fixture: tall({
          expanded: false,
          onExpandedChange: (next: unknown) => calls.push(next),
        }),
        assert: async ({ root, update }) => {
          calls.length = 0;
          controlOf(root).click();
          expect(calls, "asked").toEqual([true]);
          expect(expandedState(root), "the app refused").toBe("false");
          expect(shownHeight(root), "the app refused").toBe(40);
          update({ expanded: true });
          expect(expandedState(root), "the app agreed").toBe("true");
          expect(shownHeight(root), "the app agreed").toBe(120);
          expect(calls, "the app's own change asks nothing").toEqual([true]);
        },
        status: "holds",
      } satisfies SpoilerEntry;
    })(),
    {
      id: "Spoiler.max-height.fraction",
      says: "content taller than maxHeight by less than half a pixel shows no control, at first and after the content is measured again",
      about: "prop maxHeight",
      fixture: holding(40.4),
      assert: async ({ root }) => {
        expect(controlIn(root), "at first").toBeNull();
        resize(root, 120);
        await drawnUntil(() => controlIn(root) !== null, "no control for taller content");
        resize(root, 40.4);
        await drawnUntil(() => controlIn(root) === null, "the control stayed for 0.4 pixels");
      },
      status: "holds",
    },
    {
      id: "Spoiler.root.limited-height",
      says: "a root of a limited height scrolls the whole of its expanded content, when its overflow lets it",
      about: "part root",
      fixture: tall({ mah: 60, style: { overflow: "auto" }, expanded: true }),
      assert: ({ root, update }) => {
        for (const display of [undefined, "flex", "grid"]) {
          update({ display });
          expect(shownHeight(root), `the content, ${display}`).toBe(120);
          expect(root.offsetHeight, `the root, ${display}`).toBe(60);
          expect(root.scrollHeight, `what the root scrolls, ${display}`).toBeGreaterThanOrEqual(
            120,
          );
        }
      },
      status: "holds",
    },
    {
      id: "Spoiler.root.display",
      says: "the control stays below the content whatever display the root is given",
      about: "part root",
      fixture: tall({ display: "block" }),
      assert: ({ root, update }) => {
        for (const display of ["block", "flex", "grid"]) {
          update({ display });
          expect(contentOf(root).offsetWidth, `the width, ${display}`).toBe(root.clientWidth);
          expect(controlOf(root).getBoundingClientRect().top, display).toBe(
            contentOf(root).getBoundingClientRect().bottom,
          );
        }
      },
      status: "holds",
    },
    {
      id: "Spoiler.show-label.none",
      says: "a showLabel that renders nothing leaves collapsed content without a control",
      about: "prop showLabel",
      fixture: tall({ showLabel: null }),
      assert: ({ root, update }) => {
        for (const nothing of [null, undefined, false, true, "", []]) {
          update({ showLabel: nothing });
          expect(controlIn(root), `a label of ${JSON.stringify(nothing)}`).toBeNull();
        }
        expect(shownHeight(root), "still cut").toBe(40);
        update({ showLabel: 0 });
        expect(controlOf(root).textContent, "a label of 0").toBe("0");
      },
      status: "holds",
    },
    {
      id: "Spoiler.hide-label.none",
      says: "with a hideLabel that renders nothing, such as null, the control goes once the content is expanded",
      about: "prop hideLabel",
      fixture: tall({ hideLabel: null }),
      assert: async ({ root, update }) => {
        controlOf(root).click();
        await drawnUntil(() => shownHeight(root) === 120, "the content did not expand");
        for (const nothing of [null, undefined, false, true, "", []]) {
          update({ hideLabel: nothing });
          expect(controlIn(root), `a label of ${JSON.stringify(nothing)}`).toBeNull();
        }
        expect(root.hasAttribute("data-has-spoiler"), "data-has-spoiler").toBe(false);
        update({ hideLabel: 0 });
        expect(controlOf(root).textContent, "a label of 0").toBe("0");
      },
      status: "holds",
    },
    {
      id: "Spoiler.aria-label.show",
      says: "showAriaLabel names the control of collapsed content, which its label names without one",
      about: "prop showAriaLabel",
      fixture: tall({ showAriaLabel: "Show all of the recipe" }),
      assert: ({ root, update }) => {
        const name = () => controlOf(root).getAttribute("aria-label");
        expect(name(), "collapsed").toBe("Show all of the recipe");
        update({ expanded: true });
        expect(name(), "expanded").toBeNull();
        update({ expanded: false, showAriaLabel: undefined });
        expect(name(), "not given").toBeNull();
      },
      status: "holds",
    },
    {
      id: "Spoiler.aria-label.hide",
      says: "hideAriaLabel names the control of expanded content, which its label names without one",
      about: "prop hideAriaLabel",
      fixture: tall({ hideAriaLabel: "Hide the recipe", expanded: true }),
      assert: ({ root, update }) => {
        const name = () => controlOf(root).getAttribute("aria-label");
        expect(name(), "expanded").toBe("Hide the recipe");
        update({ expanded: false });
        expect(name(), "collapsed").toBeNull();
      },
      status: "holds",
    },
    (() => {
      const given: unknown[] = [];
      return {
        id: "Spoiler.control-ref.given",
        says: "controlRef is given the control's button",
        about: "prop controlRef",
        fixture: tall({ controlRef: (element: unknown) => given.push(element) }),
        assert: ({ root }) => {
          expect(given.at(-1), "the button").toBe(controlOf(root));
        },
        status: "holds",
      } satisfies SpoilerEntry;
    })(),
    {
      id: "Spoiler.transition-duration.given",
      says: "transitionDuration is how long the content takes to change its height, in milliseconds, 200 unless given, and 0 is at once",
      about: "prop transitionDuration",
      fixture: tall({ transitionDuration: 450 }),
      assert: ({ root, update }) => {
        const duration = () => computed(contentOf(root), "transition-duration");
        expect(duration(), "450").toBe("0.45s");
        update({ transitionDuration: 0 });
        expect(duration(), "0").toBe("0s");
        update({ transitionDuration: undefined });
        expect(duration(), "not given").toBe("0.2s");
      },
      status: "holds",
    },
    {
      id: "Spoiler.variables.transition-duration",
      says: "--spoiler-transition-duration given in style is the duration",
      about: "variable --spoiler-transition-duration",
      fixture: tall({ transitionDuration: undefined, vars: undefined }),
      assert: ({ root, update }) => {
        update({ style: { "--spoiler-transition-duration": "1s" } });
        expect(computed(contentOf(root), "transition-duration"), "style").toBe("1s");
      },
      status: "holds",
    },
    {
      id: "Spoiler.ids.given",
      says: "an id names the root and the content takes <id>-region; without one both take an id made for them, and two spoilers share none",
      about: "every part",
      fixture: unbuilt("Box", {}, [tall({ id: "recipe" }), tall(), tall({ id: "" })]),
      assert: ({ container }) => {
        const roots = [...container.querySelectorAll<HTMLElement>(".osechi-Spoiler-root")];
        expect(roots[0]?.id, "given").toBe("recipe");
        for (const root of roots) {
          expect(root.id, "id").not.toBe("");
          expect(contentOf(root).id, "content").toBe(`${root.id}-region`);
        }
        expect(new Set(roots.map(({ id }) => id)).size, "ids").toBe(3);
      },
      status: "holds",
    },
    {
      id: "Spoiler.control.margin",
      says: "a margin below given to the Spoiler starts after the control, so the control never lies over what follows",
      about: "part control",
      fixture: unbuilt("Box", {}, [tall({ mb: 0 }), unbuilt("Box", { id: "next" }, "Next")]),
      assert: ({ container }) => {
        const root = container.querySelector<HTMLElement>(".osechi-Spoiler-root");
        const next = container.querySelector<HTMLElement>("#next");
        if (root === null || next === null) throw new Error("the page is not drawn");
        expect(next.getBoundingClientRect().top, "what follows").toBeGreaterThanOrEqual(
          controlOf(root).getBoundingClientRect().bottom,
        );
      },
      status: "holds",
    },
    {
      id: "Spoiler.content.fade",
      says: "the cut edge of collapsed content fades, and content that fits or is expanded has no fade",
      about: "part content",
      fixture: tall(),
      assert: ({ root, update }) => {
        const fade = () => computed(contentOf(root), "mask-image");
        expect(fade(), "collapsed").toContain("linear-gradient");
        update({ maxHeight: 120 });
        expect(fade(), "exactly as tall").toBe("none");
        update({ maxHeight: 40, expanded: true });
        expect(fade(), "expanded").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Spoiler.content.focus",
      says: "a link in the cut part shows while it has the focus, without the fade of the cut edge, and the content keeps its place once the focus leaves it, so that a menu opened from there stays beside its target",
      about: "part content",
      fixture: unbuilt("Spoiler", { ...labels, maxHeight: 40, transitionDuration: 0 }, [
        unbuilt("Box", { h: 120 }, "Content"),
        unbuilt("Link", { href: "#rice", display: "block" }, "Rice"),
        unbuilt("Link", { href: "#tea", display: "block" }, "Tea"),
      ]),
      assert: async ({ root }) => {
        const content = contentOf(root);
        const [rice, tea] = root.querySelectorAll("a");
        if (rice === undefined || tea === undefined) throw new Error("the links are not drawn");
        const isShown = (link: HTMLElement) =>
          link.getBoundingClientRect().bottom <= content.getBoundingClientRect().bottom + 1;
        const fade = () => computed(content, "mask-image");
        expect(isShown(rice), "before").toBe(false);
        expect(fade(), "before").toContain("linear-gradient");
        for (const link of [rice, tea]) {
          link.focus();
          await drawnUntil(() => isShown(link), `${link.textContent} stays cut`);
          expect(content.scrollTop, `${link.textContent} is scrolled to`).toBeGreaterThan(0);
          expect(fade(), `at ${link.textContent}`).toBe("none");
        }
        controlOf(root).focus();
        expect(content.scrollTop, "its place").toBeGreaterThan(0);
        expect(fade(), "after").toContain("linear-gradient");
      },
      status: "holds",
    },
    {
      id: "Spoiler.content.no-landmark",
      says: "the content is no region landmark",
      about: "part content",
      fixture: tall(),
      assert: ({ root }) => {
        expect(contentOf(root).hasAttribute("role"), "role").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Spoiler.accessibility.axe",
      says: "a collapsed Spoiler and an expanded one have no accessibility violation",
      about: "every part",
      fixture: tall(),
      assert: async ({ update, axe }) => {
        expect(await axe(), "collapsed").toEqual([]);
        update({ expanded: true });
        expect(await axe(), "expanded").toEqual([]);
      },
      status: "holds",
    },
  ],
};
