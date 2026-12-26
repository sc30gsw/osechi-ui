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

const visibleBars = (rendered: Pick<Rendered, "all">) => {
  const { horizontal, vertical } = barsOf(rendered);
  return [horizontal, vertical].map((bar) => bar?.hasAttribute("data-visible"));
};

function pointer(type: string, target: Element, [x, y]: readonly [number, number], init = {}) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      isPrimary: true,
      clientX: x,
      clientY: y,
      ...init,
    }),
  );
}

type Along = "horizontal" | "vertical";

function placeOnTrack(rendered: Pick<Rendered, "all">, along: Along, share: number) {
  const track = barsOf(rendered)[along];
  if (track === undefined) throw new Error(`The area has no ${along} scrollbar.`);
  const { left, top, width, height } = track.getBoundingClientRect();
  const point =
    along === "vertical"
      ? ([left + width / 2, top + height * share] as const)
      : ([left + width * share, top + height / 2] as const);
  return [track, point] as const;
}

async function pressesThenDrags(
  rendered: Pick<Rendered, "all">,
  along: Along,
  [press, move]: readonly [number, number],
  init = {},
) {
  const [track, pressed] = placeOnTrack(rendered, along, press);
  const [, moved] = placeOnTrack(rendered, along, move);
  const isUnder = (point: readonly [number, number], when: string) =>
    vi.waitFor(() => {
      const box = track.firstElementChild?.getBoundingClientRect() ?? new DOMRect();
      const [middle, at] =
        along === "vertical"
          ? [box.top + box.height / 2, point[1]]
          : [box.left + box.width / 2, point[0]];
      expect(Math.abs(middle - at), `${along} ${when}`).toBeLessThan(1);
    });
  pointer("pointerdown", track, pressed, init);
  await isUnder(pressed, "pressed");
  pointer("pointermove", track, moved);
  await isUnder(moved, "moved");
  pointer("pointerup", track, moved);
}

const hasRoomForTheCorner = (rendered: Pick<Rendered, "root" | "all">) =>
  vi.waitFor(() =>
    expect(insetsOf(rendered.root, barsOf(rendered).vertical).bottom, "above the corner").toBe(12),
  );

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

const pressesHeard: [altKey: boolean, pointerId: number][] = [];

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
    ...([undefined, true] as const).map((scrollFade) => ({
      id: scrollFade
        ? ("ScrollArea.viewport.focus-ring-scroll-fade" as const)
        : ("ScrollArea.viewport.focus-ring" as const),
      says: `the focus ring of a viewport the keyboard focuses is drawn on the root, inside its edges${scrollFade ? ", where scrollFade does not fade it" : ""}, and a pointer's focus draws none`,
      about: "part viewport" as const,
      fixture: area({ scrollFade }),
      assert: async ({ root, at }: Rendered) => {
        const element = at(viewport);
        await vi.waitFor(() => expect(element.tabIndex, "tab stop").toBe(0));
        const ring = () =>
          ["outline-style", "outline-width", "outline-offset", "mask-image"].map((property) =>
            computed(root, property),
          );
        element.focus({ focusVisible: false });
        expect(ring()[0], "a pointer's focus").toBe("none");
        element.blur();
        element.focus({ focusVisible: true });
        expect(ring(), "the keyboard's focus").toEqual(["solid", "2px", "-2px", "none"]);
        expect(computed(element, "outline-style"), "the viewport's own").toBe("none");
      },
      status: "holds" as const,
    })),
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
      id: "ScrollArea.thumb.drag",
      says: "a thumb follows the scroll, and a drag of it scrolls the content by the same share of its length",
      about: "part thumb",
      fixture: area({}, 100, 400),
      assert: async ({ all, at }) => {
        const [, vertical] = all(thumb);
        if (vertical === undefined) throw new Error("The area has no vertical thumb.");
        const top = () => vertical.getBoundingClientRect().top;
        const start = top();
        at(viewport).scrollTo({ top: 100 });
        await vi.waitFor(() => expect(top(), "after a scroll").toBeGreaterThan(start + 10));
        const { left, top: down, height } = vertical.getBoundingClientRect();
        pointer("pointerdown", vertical, [left + 2, down + 2]);
        pointer("pointermove", vertical, [left + 2, down + 2 + height]);
        await vi.waitFor(() => expect(at(viewport).scrollTop, "dragged").toBeGreaterThan(180));
        pointer("pointerup", vertical, [left + 2, down + 2 + height]);
        expect(at(viewport).scrollTop, "by its own length").toBeLessThan(220);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.thumb.drag-right-to-left",
      says: "in right to left a drag of the horizontal thumb to the left scrolls the content that way",
      about: "part thumb",
      fixture: area({ dir: "rtl" }, 800, 40),
      assert: async ({ all, at }) => {
        const [horizontal] = all(thumb);
        if (horizontal === undefined) throw new Error("The area has no horizontal thumb.");
        await vi.waitFor(() => expect(at(viewport).tabIndex, "measured").toBe(0));
        const { right, top } = horizontal.getBoundingClientRect();
        pointer("pointerdown", horizontal, [right - 2, top + 2]);
        pointer("pointermove", horizontal, [right - 52, top + 2]);
        await vi.waitFor(() => expect(at(viewport).scrollLeft).toBeLessThan(-180));
        pointer("pointerup", horizontal, [right - 52, top + 2]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbar.track-press",
      says: "a press on the track of either scrollbar takes the middle of its thumb to the pointer and goes on as a drag, with or without Alt",
      about: "part scrollbar",
      fixture: area({}, 1000, 1000),
      assert: async (rendered) => {
        await hasRoomForTheCorner(rendered);
        for (const init of [{}, { altKey: true }]) {
          await pressesThenDrags(rendered, "vertical", [0.8, 0.4], init);
          await pressesThenDrags(rendered, "horizontal", [0.8, 0.4], init);
        }
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbar.track-press-right-to-left",
      says: "in right to left a press on the track of the horizontal scrollbar takes the middle of its thumb to the pointer and goes on as a drag",
      about: "part scrollbar",
      fixture: area({ dir: "rtl" }, 1000, 1000),
      assert: async (rendered) => {
        await hasRoomForTheCorner(rendered);
        await pressesThenDrags(rendered, "horizontal", [0.2, 0.6]);
        expect(rendered.at(viewport).scrollLeft, "scrolled").toBeLessThan(0);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbar.track-press-heard",
      says: "a listener before the scrollbar and one after it each hear a press on the track once, as the user made it",
      about: "part scrollbar",
      fixture: area({
        onPointerDown: ({ altKey, pointerId }) => pressesHeard.push([altKey, pointerId]),
      }),
      assert: async (rendered) => {
        const { at } = rendered;
        await vi.waitFor(() => expect(at(viewport).tabIndex, "measured").toBe(0));
        pressesHeard.length = 0;
        const [track, point] = placeOnTrack(rendered, "vertical", 0.8);
        const hear = ({ altKey, pointerId }: PointerEvent) =>
          pressesHeard.push([altKey, pointerId]);
        const leaves = new AbortController();
        const before = { capture: true, signal: leaves.signal };
        document.addEventListener("pointerdown", hear, before);
        track.parentElement?.addEventListener("pointerdown", hear, before);
        document.addEventListener("pointerdown", hear, { signal: leaves.signal });
        pointer("pointerdown", track, point, { pointerId: 7 });
        leaves.abort();
        pointer("pointerup", track, point, { pointerId: 7 });
        expect(at(viewport).scrollTop, "scrolled").toBeGreaterThan(0);
        expect(pressesHeard, "heard").toEqual([
          [false, 7],
          [false, 7],
          [false, 7],
          [false, 7],
        ]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbar.track-press-other",
      says: "a touch on the track takes the thumb to the finger as a mouse does, and a button other than the main one does nothing",
      about: "part scrollbar",
      fixture: area({}, 100, 1000),
      assert: async (rendered) => {
        const { at } = rendered;
        await vi.waitFor(() => expect(at(viewport).tabIndex, "measured").toBe(0));
        const [track, point] = placeOnTrack(rendered, "vertical", 0.9);
        pointer("pointerdown", track, point, { button: 2 });
        pointer("pointerup", track, point, { button: 2 });
        expect(at(viewport).scrollTop, "another button").toBe(0);
        pointer("pointerdown", track, point, { pointerType: "touch" });
        pointer("pointerup", track, point, { pointerType: "touch" });
        await vi.waitFor(() => expect(at(viewport).scrollTop, "touch").toBeGreaterThan(700));
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbar.wheel",
      says: "the wheel over a scrollbar scrolls the content, and at the end of the content is left to the page",
      about: "part scrollbar",
      fixture: area({}, 100, 200),
      assert: (rendered) => {
        const { at } = rendered;
        const { vertical } = barsOf(rendered);
        const wheel = () => {
          const event = new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true });
          vertical?.dispatchEvent(event);
          return [event.defaultPrevented, at(viewport).scrollTop];
        };
        expect(wheel(), "to the end").toEqual([true, 100]);
        expect(wheel(), "at the end").toEqual([false, 100]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbar.wheel-axis",
      says: "the wheel over a scrollbar scrolls along that scrollbar only, also when the same event comes again, and a turn only across it is left to the page",
      about: "part scrollbar",
      fixture: area({}, 1000, 1000),
      assert: async (rendered) => {
        await hasRoomForTheCorner(rendered);
        const viewportElement = rendered.at(viewport);
        const { horizontal, vertical } = barsOf(rendered);
        const wheel = (scrollbar: Element | null | undefined, deltaX: number, deltaY: number) => {
          viewportElement.scrollTo(0, 0);
          const event = new WheelEvent("wheel", {
            deltaX,
            deltaY,
            bubbles: true,
            cancelable: true,
          });
          scrollbar?.dispatchEvent(event);
          const { scrollLeft, scrollTop } = viewportElement;
          return [event.defaultPrevented, scrollLeft, scrollTop, event.deltaX, event.deltaY];
        };
        expect(wheel(vertical, 40, 0), "across the vertical one").toEqual([false, 0, 0, 40, 0]);
        expect(wheel(vertical, 40, 30), "both ways over the vertical one").toEqual([
          true,
          0,
          30,
          40,
          30,
        ]);
        expect(wheel(horizontal, 0, 30), "down the horizontal one").toEqual([false, 0, 0, 0, 30]);
        expect(wheel(horizontal, 40, 30), "both ways over the horizontal one").toEqual([
          true,
          40,
          0,
          40,
          30,
        ]);
        const again = new WheelEvent("wheel", { deltaX: 40, deltaY: 30, cancelable: true });
        viewportElement.scrollTo(0, 0);
        for (const bar of [vertical, vertical, horizontal]) bar?.dispatchEvent(again);
        expect([viewportElement.scrollLeft, viewportElement.scrollTop], "again").toEqual([40, 60]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.corner.hovered",
      says: "the corner carries data-hovered while the pointer is over a scrollbar, and there is no corner with type scroll",
      about: "part corner",
      fixture: area(),
      assert: async (rendered) => {
        const { all, at, update } = rendered;
        const { vertical } = barsOf(rendered);
        const hovered = () => at(corner).hasAttribute("data-hovered");
        expect(hovered(), "at rest").toBe(false);
        vertical?.dispatchEvent(new MouseEvent("mouseenter"));
        await vi.waitFor(() => expect(hovered(), "over it").toBe(true));
        vertical?.dispatchEvent(new MouseEvent("mouseleave"));
        await vi.waitFor(() => expect(hovered(), "away").toBe(false));
        update({ type: "scroll" });
        expect(all(corner), "scroll").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.type.hover",
      says: "with type hover the scrollbars show while the pointer is over the area, and go scrollHideDelay after it leaves",
      about: "prop type",
      fixture: area({ type: "hover", scrollHideDelay: 0 }),
      assert: async (rendered) => {
        const { root, at } = rendered;
        await vi.waitFor(() => expect(at(viewport).tabIndex, "measured").toBe(0));
        for (const [type, shown] of [
          ["pointerleave", false],
          ["pointerenter", true],
          ["pointerleave", false],
        ] as const) {
          root.dispatchEvent(new PointerEvent(type, { pointerType: "mouse" }));
          await vi.waitFor(() => expect(visibleBars(rendered), type).toEqual([shown, shown]));
        }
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
        const visible = () => visibleBars(rendered);
        await vi.waitFor(() => expect(at(viewport).tabIndex, "measured").toBe(0));
        at(viewport).scrollTo({ top: 50 });
        await vi.waitFor(() => expect(visible(), "while it scrolls").toEqual([false, true]));
        await vi.waitFor(() => expect(visible(), "after").toEqual([false, false]));
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scroll-hide-delay.default",
      says: "with no scrollHideDelay the scrollbars stay for a second after the pointer leaves",
      about: "prop scrollHideDelay",
      fixture: area({ type: "hover" }),
      assert: async (rendered) => {
        const { root, at } = rendered;
        await vi.waitFor(() => expect(at(viewport).tabIndex, "measured").toBe(0));
        root.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
        await vi.waitFor(() => expect(visibleBars(rendered), "over it").toEqual([true, true]));
        const left = performance.now();
        root.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
        await vi.waitFor(() => expect(visibleBars(rendered), "away").toEqual([false, false]), {
          timeout: 3000,
          interval: 20,
        });
        expect(performance.now() - left, "after a second").toBeGreaterThan(950);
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
            style.overflowX,
            style.overflowY,
          ];
        };
        expect(seen(), "xy").toEqual([true, true, true, "auto", "auto"]);
        update({ scrollbars: "x" });
        expect(seen(), "x").toEqual([true, false, false, "auto", "hidden"]);
        update({ scrollbars: "y" });
        expect(seen(), "y").toEqual([false, true, false, "hidden", "auto"]);
        update({ scrollbars: false });
        expect(seen(), "false").toEqual([false, false, false, "auto", "auto"]);
        update({ scrollbars: "x" });
        update({ scrollbars: "y" });
        update({ scrollbars: "xy" });
        expect(seen(), "back to xy").toEqual([true, true, true, "auto", "auto"]);
        at(viewport).scrollTo({ top: 50, left: 50 });
        expect([at(viewport).scrollTop, at(viewport).scrollLeft], "scrolled").toEqual([50, 50]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.scrollbars.removed",
      says: "a scrollbar that scrollbars takes away leaves nothing behind: text is cut at the area again, the wheel over the old scrollbar does nothing and the corner is not hovered",
      about: "prop scrollbars",
      fixture: fixture("ScrollArea", { h: 100, w: 200, type: "always" }, [
        fixture(
          "Box",
          { style: { "white-space": "nowrap", overflow: "hidden", "text-overflow": "ellipsis" } },
          "A line of text that is longer than the area is wide. ".repeat(4),
        ),
      ]),
      assert: async (rendered) => {
        const { at, update } = rendered;
        const { horizontal } = barsOf(rendered);
        const width = () => at({ part: "content" }).offsetWidth;
        await vi.waitFor(() => expect(width(), "xy").toBeGreaterThan(200));
        horizontal?.dispatchEvent(new MouseEvent("mouseenter"));
        await vi.waitFor(() =>
          expect(at(corner).hasAttribute("data-hovered"), "over it").toBe(true),
        );
        update({ scrollbars: "y" });
        await vi.waitFor(() => expect(width(), "y").toBe(200));
        update({ scrollbars: "xy" });
        await vi.waitFor(() => expect(width(), "xy again").toBeGreaterThan(200));
        const wheel = new WheelEvent("wheel", { deltaX: 50, cancelable: true });
        horizontal?.dispatchEvent(wheel);
        expect(wheel.defaultPrevented, "the wheel over the old scrollbar").toBe(false);
        expect(at(corner).hasAttribute("data-hovered"), "the old scrollbar").toBe(false);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.unstyled.placement",
      says: "with unstyled the scrollbars and the corner stay at the edges of the area",
      about: "every part",
      fixture: area({
        unstyled: true,
        styles: {
          viewport: { height: "100%" },
          scrollbar: { "min-width": "10px", "min-height": "10px" },
        },
      }),
      assert: async (rendered) => {
        const { root, at, update } = rendered;
        await vi.waitFor(() => expect(at(viewport).tabIndex, "measured").toBe(0));
        const { horizontal, vertical } = barsOf(rendered);
        expect(computed(root, "position"), "root").toBe("relative");
        await vi.waitFor(() => {
          expect(insetsOf(root, vertical), "vertical").toMatchObject({ right: 0, top: 0 });
          expect(insetsOf(root, horizontal), "horizontal").toMatchObject({ left: 0, bottom: 0 });
          expect(insetsOf(root, at(corner)), "corner").toMatchObject({ right: 0, bottom: 0 });
        });
        update({ unstyled: false, verticalScrollbarPosition: "left" });
        await vi.waitFor(() =>
          expect(insetsOf(root, vertical), "with its styles").toMatchObject({ left: 0 }),
        );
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
      id: "ScrollArea.offset-scrollbars.content",
      says: "with offsetScrollbars the viewport stays as large as the root and the content stops at the scrollbar, and a padding of the root is inside its size",
      about: "prop offsetScrollbars",
      fixture: fixture(
        "ScrollArea",
        { h: 100, w: 200, type: "always", offsetScrollbars: true },
        "Content",
      ),
      assert: ({ root, at, update }) => {
        const content = at({ part: "content" });
        const sizes = () =>
          [root, at(viewport)].map((each) => [each.offsetWidth, each.offsetHeight]);
        expect(sizes(), "root and viewport").toEqual([
          [200, 100],
          [200, 100],
        ]);
        expect(content.offsetWidth, "content").toBe(188);
        update({ p: 10 });
        expect(sizes(), "with a padding").toEqual([
          [200, 100],
          [180, 80],
        ]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.offset-scrollbars.room-variable",
      says: "a style that sets --scrollarea-offset-size changes the padding of offsetScrollbars and not the scrollbar",
      about: "prop offsetScrollbars",
      fixture: area({ offsetScrollbars: true, style: { "--scrollarea-offset-size": "30px" } }),
      assert: (rendered) => {
        expect(computed(rendered.at(viewport), "padding-right"), "padding").toBe("30px");
        expect(barsOf(rendered).vertical?.offsetWidth, "scrollbar").toBe(12);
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
      id: "ScrollArea.scroll-fade.no-scrollbars",
      says: "scrollFade fades no edge with scrollbars={false}, and fades the axis it names there all the same",
      about: "prop scrollFade",
      fixture: area({ scrollFade: true, scrollbars: false }),
      assert: async ({ at, update }) => {
        const element = at(viewport);
        expect(fadedEdges(element), "true").toEqual([]);
        update({ scrollFade: "y" });
        await vi.waitFor(() => expect(fadedEdges(element), "y").toEqual(["bottom"]));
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
      fixture: area({
        ...tellsEdges,
        onScrollPositionChange: ({ y }) => reached.push(`${y}`),
      }),
      assert: async ({ at }) => {
        await tellsAt(at(viewport), { top: 300 }, ["300"]);
        await tellsAt(at(viewport), { top: 500 }, ["400", "bottom"]);
      },
      status: "holds",
    },
    {
      id: "ScrollArea.on-bottom-reached.within-a-pixel",
      says: "a scroll that stops one pixel before the bottom or the right edge has reached it, one that stops two pixels before has not, and a second scroll at the edge tells nothing again; a scroll has reached the top or the left edge only when it is there",
      about: "prop onBottomReached",
      fixture: area({
        ...tellsEdges,
        onScrollPositionChange: ({ x, y }) => reached.push(`${x} ${y}`),
      }),
      assert: async ({ at }) => {
        await tellsAt(at(viewport), { left: 298, top: 398 }, ["298 398"]);
        await tellsAt(at(viewport), { left: 299, top: 399 }, ["299 399", "bottom", "right"]);
        await tellsAt(at(viewport), { left: 300, top: 400 }, ["300 400"]);
        await tellsAt(at(viewport), { left: 1, top: 1 }, ["1 1"]);
        await tellsAt(at(viewport), { left: 0, top: 0 }, ["0 0", "left", "top"]);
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
      id: "ScrollArea.on-left-reached.right-to-left-within-a-pixel",
      says: "in right to left a scroll that stops one pixel before the left edge has reached it, as at the end of content whose width is a fraction, and one that stops one pixel before the right edge has not reached that",
      about: "prop onLeftReached",
      fixture: area({
        ...tellsEdges,
        dir: "rtl",
        onScrollPositionChange: () => reached.push("at"),
      }),
      assert: async ({ at }) => {
        await tellsAt(at(viewport), { left: -298 }, ["at"]);
        await tellsAt(at(viewport), { left: -299 }, ["at", "left"]);
        await tellsAt(at(viewport), { left: -1 }, ["at"]);
        await tellsAt(at(viewport), { left: 0 }, ["at", "right"]);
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
        update({ overscrollBehavior: "none" });
        expect(behaviour(), "y, changed").toEqual(["auto", "none"]);
        update({ overscrollBehavior: undefined });
        expect(behaviour(), "not given").toEqual(["auto", "auto"]);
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
      id: "ScrollArea.autosize.root",
      says: "ScrollArea.Autosize is one area: what it is given for its root and its parts, and the theme's defaultProps, reach them",
      about: "export ScrollAreaAutosize",
      fixture: {
        ...unbuilt(
          "ScrollAreaAutosize",
          {
            id: "given",
            ref: (element: unknown) => (received = element),
            class: "given-class",
            style: { "outline-width": "3px" },
            classes: { thumb: "given-thumb" },
            mod: { open: true },
            size: "large",
            variant: "quiet",
            mt: 12,
            w: 200,
            mah: 100,
          },
          long(100, 300),
        ),
        provider: {
          unbuilt: {
            theme: {
              components: { ScrollAreaAutosize: { defaultProps: { scrollbarSize: 20 } } },
            },
          },
        },
      },
      assert: ({ root, all }) => {
        const of = "ScrollAreaAutosize";
        expect(received, "ref").toBe(root);
        expect(root.id, "attribute").toBe("given");
        expect(root.classList.contains("given-class"), "class").toBe(true);
        expect(root.style.outlineWidth, "style").toBe("3px");
        expect(root.dataset, "mod, size and variant").toMatchObject({
          open: "",
          size: "large",
          variant: "quiet",
        });
        expect([computed(root, "margin-top"), root.offsetWidth], "style props").toEqual([
          "12px",
          200,
        ]);
        expect(
          all({ of, ...thumb }).map((each) => each.classList.contains("given-thumb")),
          "classes",
        ).toEqual([true, true]);
        expect(computed(root, "--scrollarea-scrollbar-size"), "theme").toContain("1.25rem");
      },
      status: "holds",
    },
    {
      id: "ScrollArea.autosize.scroll-fade",
      says: "ScrollArea.Autosize fades the edges that scrollFade names",
      about: "export ScrollAreaAutosize",
      fixture: autosize({ mah: 100, scrollFade: true }, 300),
      assert: async ({ at }) => {
        const element = at({ of: "ScrollAreaAutosize", ...viewport });
        await vi.waitFor(() => expect(fadedEdges(element)).toEqual(["bottom"]));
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
