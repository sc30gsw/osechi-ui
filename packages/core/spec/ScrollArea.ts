import { expect, vi } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Node, Props, PropsOf, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "scrollbarSize",
    "type",
    "scrollHideDelay",
    "scrollbars",
    "offsetScrollbars",
    "scrollFade",
    "scrollFadeSize",
    "viewportRef",
    "viewportProps",
    "onScrollPositionChange",
    "onBottomReached",
    "onTopReached",
    "onLeftReached",
    "onRightReached",
    "overscrollBehavior",
    "startScrollPosition",
    "verticalScrollbarPosition",
  ],
  parts: ["root", "viewport", "content", "scrollbar", "thumb", "corner"],
  variables: [
    "--scrollarea-scrollbar-size",
    "--scrollarea-fade-size",
    "--scrollarea-over-scroll-behavior",
  ],
  exports: ["ScrollAreaAutosize"],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

const long = (width: number, height: number) => [
  fixture("Box", { style: { width: `${width}px`, height: `${height}px` } }, "Content"),
];

const area = (props: PropsOf<"ScrollArea"> = {}, width = 500, height = 500): Node<"ScrollArea"> =>
  fixture("ScrollArea", { h: 100, w: 200, type: "always", ...props }, long(width, height));

const plain = (props: Props): Node<"ScrollArea"> =>
  unbuilt("ScrollArea", { type: "always", ...props }, long(500, 40));

const autosize = (props: PropsOf<"ScrollAreaAutosize">, height: number) =>
  fixture("ScrollAreaAutosize", { w: 200, type: "always", ...props }, long(100, height));

const viewport = { part: "viewport" } as const;
const scrollbar = { part: "scrollbar" } as const;
const thumb = { part: "thumb" } as const;
const corner = { part: "corner" } as const;

function barsOf({ all }: Pick<Rendered, "all">) {
  const bars = all(scrollbar);
  const along = (orientation: string) =>
    bars.find((bar) => bar.dataset.orientation === orientation);
  return { horizontal: along("horizontal"), vertical: along("vertical") };
}

function insetsOf(root: HTMLElement, element: Element | undefined) {
  if (element === undefined) throw new Error("The area has no such scrollbar.");
  const outer = root.getBoundingClientRect();
  const { left, right, top, bottom } = element.getBoundingClientRect();
  return {
    left: Math.round(left - outer.left),
    right: Math.round(outer.right - right),
    top: Math.round(top - outer.top),
    bottom: Math.round(outer.bottom - bottom),
  };
}

const drawn = (element: Element | undefined) =>
  element !== undefined && getComputedStyle(element).display !== "none";

const fadedEdges = (element: HTMLElement) =>
  ["top", "bottom", "left", "right"].filter((edge) => element.hasAttribute(`data-fade-${edge}`));

const reached: string[] = [];

const tellsEdges = {
  onTopReached: () => reached.push("top"),
  onBottomReached: () => reached.push("bottom"),
  onLeftReached: () => reached.push("left"),
  onRightReached: () => reached.push("right"),
};

async function tellsAt(element: HTMLElement, to: ScrollToOptions, edges: readonly string[]) {
  reached.length = 0;
  element.scrollTo(to);
  await vi.waitFor(() => expect([...reached].sort(), JSON.stringify(to)).toEqual([...edges]));
}

const {
  renderRoot: _renderRoot,
  "mod over the component's data attributes": _modOverOwn,
  ...sharedStatuses
} = layoutStatuses;

let received: unknown;

export const scrollAreaSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "ScrollArea",
      reference,
      fixture: plain,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("ScrollArea", plain),
    {
      id: "ScrollArea.parts.structure",
      says: "the root clips and holds a viewport that scrolls the content, a horizontal and a vertical scrollbar with a thumb each, and the corner between them",
      about: "every part",
      fixture: area(),
      assert: (rendered) => {
        const { root, at, all } = rendered;
        const { horizontal, vertical } = barsOf(rendered);
        expect(computed(root, "overflow"), "root").toBe("hidden");
        expect(at(viewport).parentElement, "viewport").toBe(root);
        expect(at({ part: "content" }).parentElement, "content").toBe(at(viewport));
        expect(at({ part: "content" }).textContent, "children").toBe("Content");
        expect(all(scrollbar), "scrollbars").toEqual([horizontal, vertical]);
        expect(
          all(thumb).map((each) => each.parentElement),
          "thumbs",
        ).toEqual([horizontal, vertical]);
        expect(at(corner).parentElement, "corner").toBe(root);
        expect(at(viewport).hasAttribute("data-scrollarea-viewport"), "marked").toBe(true);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.viewport.native",
      says: "the viewport fills the root, scrolls natively with the browser's scrollbars hidden, and is a tab stop",
      about: "part viewport",
      fixture: area(),
      assert: async ({ root, at }) => {
        const element = at(viewport);
        expect([element.offsetWidth, element.offsetHeight], "size").toEqual([
          root.clientWidth,
          root.clientHeight,
        ]);
        expect(computed(element, "scrollbar-width"), "native scrollbars").toBe("none");
        await vi.waitFor(() => expect(element.tabIndex, "tab stop").toBe(0));
        element.scrollTo({ top: 60, left: 30 });
        expect([element.scrollTop, element.scrollLeft], "scrolled").toEqual([60, 30]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbar.accessibility",
      says: "the scrollbars and the corner are hidden from assistive technology, and axe finds nothing",
      about: "part scrollbar",
      fixture: area(),
      assert: async ({ all, at, axe }) => {
        for (const each of [...all(scrollbar), at(corner)]) {
          expect(each.closest('[aria-hidden="true"]'), "aria-hidden").not.toBeNull();
        }
        await vi.waitFor(() => expect(at(viewport).tabIndex, "tab stop").toBe(0));
        expect(await axe(), "axe").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.thumb.length",
      says: "each thumb is as long as the share of the content that shows",
      about: "part thumb",
      fixture: area({}, 400, 400),
      assert: async ({ all, at }) => {
        await vi.waitFor(() => {
          const [across, down] = all(thumb).map((each) => {
            const { width, height } = each.getBoundingClientRect();
            const { width: trackWidth, height: trackHeight } =
              each.parentElement?.getBoundingClientRect() ?? new DOMRect();
            return each.dataset.orientation === "horizontal"
              ? width / (trackWidth - 4.8)
              : height / (trackHeight - 4.8);
          });
          expect(across, "horizontal").toBeCloseTo(at(viewport).clientWidth / 400, 1);
          expect(down, "vertical").toBeCloseTo(at(viewport).clientHeight / 400, 1);
        });
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbar-size.value",
      says: "scrollbarSize is the width of the vertical scrollbar and the height of the horizontal one, 12px by default, and the scrollbars stop short of the corner",
      about: "prop scrollbarSize",
      fixture: area(),
      assert: async (rendered) => {
        const { root, at, update } = rendered;
        const { horizontal, vertical } = barsOf(rendered);
        for (const [size, pixels] of [
          [undefined, 12],
          [20, 20],
          ["0.5rem", 8],
        ] as const) {
          update({ scrollbarSize: size });
          await vi.waitFor(() => {
            expect(vertical?.offsetWidth, `${size} across`).toBe(pixels);
            expect(horizontal?.offsetHeight, `${size} down`).toBe(pixels);
            expect(insetsOf(root, vertical), `${size} vertical`).toMatchObject({
              top: 0,
              right: 0,
              bottom: pixels,
            });
            expect(insetsOf(root, horizontal), `${size} horizontal`).toMatchObject({
              left: 0,
              right: pixels,
              bottom: 0,
            });
            expect([at(corner).offsetWidth, at(corner).offsetHeight], `${size} corner`).toEqual([
              pixels,
              pixels,
            ]);
          });
        }
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbar-size.variable",
      says: "scrollbarSize given a number writes --scrollarea-scrollbar-size in rem on the root",
      about: "variable --scrollarea-scrollbar-size",
      fixture: area({ scrollbarSize: 20 }),
      assert: ({ root }) => {
        expect(computed(root, "--scrollarea-scrollbar-size")).toContain("1.25rem");
      },
      status: "holds",
    },
    {
      id: "ScrollArea.type.shows",
      says: "a scrollbar shows with type always when nothing overflows, with auto only where the content overflows, with hover and scroll at rest not at all, and never is not drawn",
      about: "prop type",
      fixture: area({ scrollHideDelay: 0 }, 500, 40),
      assert: async (rendered) => {
        const { at, update } = rendered;
        const { horizontal, vertical } = barsOf(rendered);
        const visible = () =>
          [horizontal, vertical].map((bar) => bar?.hasAttribute("data-visible") && drawn(bar));
        await vi.waitFor(() => expect(visible(), "always").toEqual([true, true]));
        update({ type: "auto" });
        await vi.waitFor(() => expect(visible(), "auto").toEqual([true, false]));
        update({ type: "scroll" });
        await vi.waitFor(() => expect(visible(), "scroll").toEqual([false, false]));
        update({ type: "hover" });
        await vi.waitFor(() => expect(visible(), "hover").toEqual([false, false]));
        update({ type: "never" });
        expect([drawn(horizontal), drawn(vertical), drawn(at(corner))], "never").toEqual([
          false,
          false,
          false,
        ]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scroll-hide-delay.after-a-scroll",
      says: "with type scroll the scrollbar of the axis that scrolls shows, and goes scrollHideDelay after the scroll ends",
      about: "prop scrollHideDelay",
      fixture: area({ type: "scroll", scrollHideDelay: 0 }),
      assert: async (rendered) => {
        const { at } = rendered;
        const { horizontal, vertical } = barsOf(rendered);
        const visible = () =>
          [horizontal, vertical].map((bar) => bar?.hasAttribute("data-visible"));
        await vi.waitFor(() => expect(at(viewport).tabIndex, "measured").toBe(0));
        at(viewport).scrollTo({ top: 50 });
        await vi.waitFor(() => expect(visible(), "while it scrolls").toEqual([false, true]));
        await vi.waitFor(() => expect(visible(), "after").toEqual([false, false]));
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbars.axes",
      says: "scrollbars draws the scrollbars it names, scrolls only their axes and draws the corner for both, and scrollbars={false} draws none and still scrolls both",
      about: "prop scrollbars",
      fixture: area(),
      assert: (rendered) => {
        const { all, at, update } = rendered;
        const seen = () => {
          const { horizontal, vertical } = barsOf(rendered);
          const style = getComputedStyle(at(viewport));
          return [
            horizontal !== undefined,
            vertical !== undefined,
            all(corner).length === 1,
            style.overflowX !== "hidden",
            style.overflowY !== "hidden",
          ];
        };
        expect(seen(), "xy").toEqual([true, true, true, true, true]);
        update({ scrollbars: "x" });
        expect(seen(), "x").toEqual([true, false, false, true, false]);
        update({ scrollbars: "y" });
        expect(seen(), "y").toEqual([false, true, false, false, true]);
        update({ scrollbars: false });
        expect(seen(), "false").toEqual([false, false, false, true, true]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.offset-scrollbars.padding",
      says: "offsetScrollbars pads the viewport by the scrollbar's size on the axes it names, and none without it",
      about: "prop offsetScrollbars",
      fixture: area({}, 500, 40),
      assert: ({ at, update }) => {
        const padding = () => [
          computed(at(viewport), "padding-right"),
          computed(at(viewport), "padding-bottom"),
        ];
        expect(padding(), "none").toEqual(["0px", "0px"]);
        update({ offsetScrollbars: true });
        expect(padding(), "true").toEqual(["12px", "12px"]);
        update({ offsetScrollbars: "x" });
        expect(padding(), "x").toEqual(["0px", "12px"]);
        update({ offsetScrollbars: "y" });
        expect(padding(), "y").toEqual(["12px", "0px"]);
        update({ scrollbars: "x" });
        expect(padding(), "y with no vertical scrollbar").toEqual(["0px", "0px"]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.offset-scrollbars.present",
      says: 'offsetScrollbars="present" pads and draws a scrollbar only on an axis whose content overflows',
      about: "prop offsetScrollbars",
      fixture: area({ offsetScrollbars: "present" }, 500, 40),
      assert: async (rendered) => {
        const { at } = rendered;
        const { horizontal, vertical } = barsOf(rendered);
        await vi.waitFor(() => {
          expect(computed(at(viewport), "padding-bottom"), "overflowing").toBe("12px");
          expect(computed(at(viewport), "padding-right"), "fitting").toBe("0px");
          expect([drawn(horizontal), drawn(vertical)], "scrollbars").toEqual([true, false]);
        });
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scroll-fade.edges",
      says: "scrollFade fades each edge that hides more of the content, on the axes of scrollbars or on the one it names, and no edge without it",
      about: "prop scrollFade",
      fixture: area(),
      assert: async ({ at, update }) => {
        const element = at(viewport);
        const fades = (edges: readonly string[], why: string) =>
          vi.waitFor(() => expect(fadedEdges(element), why).toEqual(edges));
        await fades([], "none");
        expect(computed(element, "mask-image"), "no mask").toBe("none");
        update({ scrollFade: true });
        await fades(["bottom", "right"], "at the start");
        expect(computed(element, "mask-image"), "a mask").toContain("linear-gradient");
        element.scrollTo({ top: 50, left: 50 });
        await fades(["top", "bottom", "left", "right"], "in the middle");
        element.scrollTo({ top: 500, left: 500 });
        await fades(["top", "left"], "at the end");
        update({ scrollFade: "x" });
        await fades(["left"], "x");
        update({ scrollFade: true, scrollbars: "y" });
        await fades(["top"], "true with scrollbars y");
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scroll-fade.right-to-left",
      says: "in right to left the fade is on the left while the content hides more there",
      about: "prop scrollFade",
      fixture: area({ scrollFade: true, dir: "rtl" }),
      assert: async ({ at }) => {
        await vi.waitFor(() => expect(fadedEdges(at(viewport))).toEqual(["bottom", "left"]));
        at(viewport).scrollTo({ left: -500 });
        await vi.waitFor(() => expect(fadedEdges(at(viewport))).toEqual(["bottom", "right"]));
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scroll-fade-size.value",
      says: "scrollFadeSize is the length of the fade, 2rem by default",
      about: "prop scrollFadeSize",
      fixture: area({ scrollFade: "y" }),
      assert: async ({ at, update }) => {
        await vi.waitFor(() => expect(fadedEdges(at(viewport))).toEqual(["bottom"]));
        expect(computed(at(viewport), "mask-image"), "default").toContain("100% - 32px");
        update({ scrollFadeSize: 48 });
        expect(computed(at(viewport), "mask-image"), "48").toContain("100% - 48px");
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scroll-fade-size.variable",
      says: "scrollFadeSize given a number writes --scrollarea-fade-size in rem on the root",
      about: "variable --scrollarea-fade-size",
      fixture: area({ scrollFadeSize: 48 }),
      assert: ({ root }) => {
        expect(computed(root, "--scrollarea-fade-size")).toContain("3rem");
      },
      status: "holds",
    },
    {
      id: "ScrollArea.viewport-ref.element",
      says: "viewportRef receives the viewport",
      about: "prop viewportRef",
      fixture: area({ viewportRef: (element) => (received = element) }),
      assert: ({ at }) => {
        expect(received).toBe(at(viewport));
      },
      status: "holds",
    },
    {
      id: "ScrollArea.viewport-props.reach",
      says: "viewportProps reach the viewport, their class and style join its own, and their onScroll runs beside the component's",
      about: "prop viewportProps",
      fixture: area({
        onScrollPositionChange: () => reached.push("position"),
        viewportProps: {
          id: "given-viewport",
          role: "region",
          "aria-label": "Releases",
          class: "given-class",
          style: { "outline-width": "3px" },
          onScroll: () => reached.push("scroll"),
        },
      }),
      assert: async ({ at, classOf }) => {
        const element = at(viewport);
        expect(element.id, "id").toBe("given-viewport");
        expect(element.getAttribute("role"), "role").toBe("region");
        expect(element.classList.contains("given-class"), "the given class").toBe(true);
        expect(element.classList.contains(classOf(viewport)), "the part's class").toBe(true);
        expect(element.style.outlineWidth, "style").toBe("3px");
        await tellsAt(element, { top: 20 }, ["position", "scroll"]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.on-scroll-position-change.values",
      says: "onScrollPositionChange receives the scrollLeft and scrollTop of the viewport",
      about: "prop onScrollPositionChange",
      fixture: area({ onScrollPositionChange: (position) => (received = position) }),
      assert: async ({ at }) => {
        at(viewport).scrollTo({ left: 30, top: 60 });
        await vi.waitFor(() => expect(received).toEqual({ x: 30, y: 60 }));
      },
      status: "holds",
    },
    {
      id: "ScrollArea.on-bottom-reached.at-the-end",
      says: "onBottomReached is called when a scroll arrives at the bottom, and not before",
      about: "prop onBottomReached",
      fixture: area(tellsEdges),
      assert: async ({ at }) => {
        at(viewport).scrollTo({ top: 300 });
        await tellsAt(at(viewport), { top: 500 }, ["bottom"]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.on-top-reached.back",
      says: "onTopReached is called when a scroll comes back to the top",
      about: "prop onTopReached",
      fixture: area(tellsEdges),
      assert: async ({ at }) => {
        await tellsAt(at(viewport), { top: 500 }, ["bottom"]);
        await tellsAt(at(viewport), { top: 0 }, ["top"]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.on-right-reached.either-direction",
      says: "onRightReached is called when a scroll arrives at the right edge, in left to right at the end and in right to left back at the start",
      about: "prop onRightReached",
      fixture: area(tellsEdges),
      assert: async ({ at }) => {
        await tellsAt(at(viewport), { left: 500 }, ["right"]);
        await tellsAt(at(viewport), { left: 0 }, ["left"]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.on-left-reached.right-to-left",
      says: "onLeftReached is called when a scroll arrives at the left edge, in right to left at the end of the content",
      about: "prop onLeftReached",
      fixture: area({ ...tellsEdges, dir: "rtl" }),
      assert: async ({ at }) => {
        await tellsAt(at(viewport), { left: -500 }, ["left"]);
        await tellsAt(at(viewport), { left: 0 }, ["right"]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.overscroll-behavior.axis",
      says: "overscrollBehavior is that of the viewport, on both axes or on the one that scrollbars names",
      about: "prop overscrollBehavior",
      fixture: area({ overscrollBehavior: "contain" }),
      assert: ({ at, update }) => {
        const behaviour = () => {
          const style = getComputedStyle(at(viewport));
          return [style.overscrollBehaviorX, style.overscrollBehaviorY];
        };
        expect(behaviour(), "xy").toEqual(["contain", "contain"]);
        update({ scrollbars: "x" });
        expect(behaviour(), "x").toEqual(["contain", "auto"]);
        update({ scrollbars: "y" });
        expect(behaviour(), "y").toEqual(["auto", "contain"]);
        update({ overscrollBehavior: undefined });
        expect(behaviour(), "none").toEqual(["auto", "auto"]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.overscroll-behavior.variable",
      says: "overscrollBehavior writes --scrollarea-over-scroll-behavior on the root",
      about: "variable --scrollarea-over-scroll-behavior",
      fixture: area({ overscrollBehavior: "none", scrollbars: "y" }),
      assert: ({ root }) => {
        expect(computed(root, "--scrollarea-over-scroll-behavior")).toBe("auto none");
      },
      status: "holds",
    },
    {
      id: "ScrollArea.start-scroll-position.mount",
      says: "startScrollPosition is where the viewport is scrolled to when it goes on the page, an axis left out at 0",
      about: "prop startScrollPosition",
      fixture: area({ startScrollPosition: { y: 60 } }),
      assert: ({ at }) => {
        expect([at(viewport).scrollLeft, at(viewport).scrollTop]).toEqual([0, 60]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.vertical-scrollbar-position.sides",
      says: "the vertical scrollbar is at the end of a line, and on the side verticalScrollbarPosition names in either direction, with the corner, the padding and the horizontal scrollbar to match",
      about: "prop verticalScrollbarPosition",
      fixture: area({ offsetScrollbars: true }),
      assert: async (rendered) => {
        const { root, at, update } = rendered;
        const { horizontal, vertical } = barsOf(rendered);
        for (const [dir, position, side, other] of [
          ["ltr", undefined, "right", "left"],
          ["rtl", undefined, "left", "right"],
          ["ltr", "left", "left", "right"],
          ["rtl", "left", "left", "right"],
          ["ltr", "right", "right", "left"],
          ["rtl", "right", "right", "left"],
        ] as const) {
          update({ dir, verticalScrollbarPosition: position });
          await vi.waitFor(() => {
            const where = `${dir} ${position}`;
            expect(insetsOf(root, vertical)[side], `${where} vertical`).toBe(0);
            expect(insetsOf(root, at(corner))[side], `${where} corner`).toBe(0);
            expect(insetsOf(root, horizontal), `${where} horizontal`).toMatchObject({
              [side]: 12,
              [other]: 0,
            });
            expect(
              [`padding-${side}`, `padding-${other}`].map((name) => computed(at(viewport), name)),
              `${where} padding`,
            ).toEqual(["12px", "0px"]);
          });
        }
      },
      status: "holds",
    },
    {
      id: "ScrollArea.autosize.grows",
      says: "ScrollArea.Autosize is as tall as its content up to its maximum height, and scrolls beyond it",
      about: "export ScrollAreaAutosize",
      fixture: autosize({ mah: 100 }, 50),
      assert: ({ root, at, update }) => {
        const of = "ScrollAreaAutosize";
        expect(root.hasAttribute("data-autosize"), "data-autosize").toBe(true);
        expect(root.offsetHeight, "50px of content").toBe(50);
        update({ mah: 30 });
        expect(root.offsetHeight, "at a maximum of 30px").toBe(30);
        at({ of, ...viewport }).scrollTo({ top: 100 });
        expect(at({ of, ...viewport }).scrollTop, "scrolled").toBe(20);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.autosize.on-overflow-change",
      says: "onOverflowChange is called with true when the content is taller than the area may grow",
      about: "export ScrollAreaAutosize",
      fixture: autosize({ mah: 100, onOverflowChange: (value) => (received = value) }, 300),
      assert: async () => {
        await vi.waitFor(() => expect(received).toBe(true));
      },
      status: "holds",
    },
  ],
};
