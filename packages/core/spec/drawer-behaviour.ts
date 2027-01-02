import { expect, vi } from "vite-plus/test";
import { closeGuardOutside } from "#/spec/close-guard-behaviour.ts";
import { drawer, pullOn } from "#/spec/drawer-actions.ts";
import type { DrawerEntry } from "#/spec/drawer-reference.ts";
import { atRest, drawnUntil, unbuilt } from "#/spec/fixtures.ts";
import type { Children, Props, Rendered } from "#/spec/format.ts";
import { escape, focused, isOpen, press, scrollLocked } from "#/spec/modal-actions.ts";

const box = (element: Element) => element.getBoundingClientRect();

type Closing = Pick<DrawerEntry, "id" | "says" | "about"> & {
  readonly given?: Props;
  readonly children?: Children;
  readonly calls: number;
  readonly act: (rendered: Rendered) => void | Promise<void>;
};

function closing({ given = {}, children, calls, act, ...entry }: Closing): DrawerEntry {
  const closes = vi.fn();
  return {
    ...entry,
    fixture: drawer({ size: 200, onClose: closes, ...given }, children),
    assert: async (rendered) => {
      closes.mockClear();
      await vi.waitFor(() => expect(isOpen(rendered.at({ part: "content" })), "open").toBe(true));
      await act(rendered);
      await atRest();
      expect(closes, "calls of onClose").toHaveBeenCalledTimes(calls);
    },
    status: "holds",
  };
}

const pulledAway = (target: Element) => {
  const pull = pullOn(target);
  pull.to(-150, 0);
  pull.letGo();
};

const pulledOn =
  (part: string, x: number, y: number) =>
  ({ at }: Rendered) => {
    const pull = pullOn(at({ part }));
    pull.to(x, y);
    pull.letGo();
  };

const closings: readonly DrawerEntry[] = [
  closing({
    id: "Drawer.press.close-button",
    says: "a press on the Close button calls onClose once",
    about: "prop onClose",
    calls: 1,
    act: ({ at }) => at({ part: "close" }).click(),
  }),
  closing({
    id: "Drawer.press.outside",
    says: "a press on the overlay calls onClose once",
    about: "prop closeOnClickOutside",
    calls: 1,
    act: () => press(document.elementFromPoint(window.innerWidth - 5, 5) ?? document.body),
  }),
  closing({
    id: "Drawer.press.outside-off",
    says: "with closeOnClickOutside={false} a press on the overlay calls nothing",
    about: "prop closeOnClickOutside",
    given: { closeOnClickOutside: false },
    calls: 0,
    act: ({ at }) => press(at({ part: "overlay" })),
  }),
  closing({
    id: "Drawer.escape.closes",
    says: "Escape calls onClose once",
    about: "prop closeOnEscape",
    calls: 1,
    act: () => void escape(),
  }),
  closing({
    id: "Drawer.escape.off",
    says: "with closeOnEscape={false} Escape calls nothing",
    about: "prop closeOnEscape",
    given: { closeOnEscape: false },
    calls: 0,
    act: () => void escape(),
  }),
  closing({
    id: "Drawer.swipe.closes",
    says: "a pull to its side by a quarter of its size calls onClose once when it is let go",
    about: "prop withSwipe",
    calls: 1,
    act: pulledOn("body", -60, 0),
  }),
  closing({
    id: "Drawer.swipe.short",
    says: "a pull by less than a quarter of its size calls nothing",
    about: "prop withSwipe",
    calls: 0,
    act: pulledOn("body", -40, 0),
  }),
  closing({
    id: "Drawer.swipe.flick",
    says: "a quick flick to its side calls onClose once however short it is",
    about: "prop withSwipe",
    calls: 1,
    act: ({ at }) => {
      const pull = pullOn(at({ part: "body" }));
      pull.to(-8, 0, 20);
      pull.to(-38, 0, 20);
      pull.letGo(20);
    },
  }),
  closing({
    id: "Drawer.swipe.flick-in-one-move",
    says: "a quick flick that the page hears of in one move calls onClose, and a slow press that jumps as far does not",
    about: "prop withSwipe",
    calls: 1,
    act: ({ at }) => {
      const slow = pullOn(at({ part: "body" }));
      slow.to(-20, 0, 500);
      slow.letGo(8);
      const quick = pullOn(at({ part: "body" }));
      quick.to(-20, 0, 16);
      quick.letGo(8);
    },
  }),
  closing({
    id: "Drawer.swipe.away",
    says: "a pull away from its side, or along it, calls nothing",
    about: "prop withSwipe",
    calls: 0,
    act: (rendered) => {
      pulledOn("body", 90, 0)(rendered);
      pulledOn("body", 0, 90)(rendered);
    },
  }),
  closing({
    id: "Drawer.swipe.off",
    says: "with withSwipe={false} no pull calls anything",
    about: "prop withSwipe",
    given: { withSwipe: false },
    calls: 0,
    act: pulledOn("body", -150, 0),
  }),
  closing({
    id: "Drawer.swipe.no-swipe",
    says: "a press on a button or on an element with data-drawer-no-swipe pulls nothing",
    about: "prop withSwipe",
    children: [
      unbuilt("Button", {}, "Keep"),
      unbuilt("Box", { "data-drawer-no-swipe": "", "data-map": "" }, "Map"),
    ],
    calls: 0,
    act: async ({ at }) => {
      const body = at({ part: "body" });
      for (const selector of ["button", "[data-map]"]) {
        const target = body.querySelector(selector);
        if (target === null) throw new Error(`the body holds no ${selector}`);
        const pull = pullOn(target);
        pull.to(-150, 0);
        pull.letGo();
      }
    },
  }),
  closing({
    id: "Drawer.swipe.threshold",
    says: "swipeThreshold is the part of its size that a pull has to reach",
    about: "prop swipeThreshold",
    given: { swipeThreshold: 0.6 },
    calls: 1,
    act: (rendered) => {
      pulledOn("body", -110, 0)(rendered);
      pulledOn("body", -130, 0)(rendered);
    },
  }),
  closing({
    id: "Drawer.swipe.no-click",
    says: "a pull that is let go on a label does not click it",
    about: "prop withSwipe",
    children: [unbuilt("Checkbox", { label: "Remember me" })],
    calls: 0,
    act: ({ at }) => {
      const label = at({ part: "body" }).querySelector("label");
      if (label === null) throw new Error("the Checkbox has no label");
      const checkbox = label.control;
      const pull = pullOn(label);
      pull.to(-30, 0);
      pull.letGo();
      label.click();
      expect(checkbox, "the box of the label").toHaveProperty("checked", false);
    },
  }),
  {
    id: "Drawer.swipe.app-click",
    says: "a click that the app makes in onClose is heard after a pull",
    about: "prop onClose",
    fixture: drawer({ size: 200, onClose: () => document.body.click() }),
    assert: async ({ at }) => {
      const heard = vi.fn();
      document.body.addEventListener("click", heard);
      try {
        pulledAway(at({ part: "body" }));
        await atRest();
        expect(heard, "clicks").toHaveBeenCalledTimes(1);
      } finally {
        document.body.removeEventListener("click", heard);
      }
    },
    status: "holds",
  },
  closing({
    id: "Drawer.swipe.no-threshold",
    says: "with swipeThreshold={0} a press on the bar that does not move calls nothing",
    about: "prop swipeThreshold",
    given: { swipeThreshold: 0, withHandle: true },
    calls: 0,
    act: pulledOn("handle", 0, 0),
  }),
  closing({
    id: "Drawer.swipe.above-the-keyboard",
    says: "with the on-screen keyboard open a press on the bar of a Drawer at a snap point calls nothing",
    about: "prop snapPoints",
    given: {
      position: "bottom",
      snapPoints: [0.5, 1],
      defaultActiveSnapPoint: 0.5,
      withHandle: true,
    },
    calls: 0,
    act: async (rendered) => {
      const content = rendered.at({ part: "content" });
      content.style.setProperty("--keyboard-inset", `${window.innerHeight * 0.4}px`);
      await vi.waitFor(() =>
        expect(box(content).height, "half of what the keyboard leaves").toBeCloseTo(
          window.innerHeight * 0.3,
          0,
        ),
      );
      pulledOn("handle", 0, 0)(rendered);
    },
  }),
  closing({
    id: "Drawer.swipe.shadow",
    says: "a press on a field inside a web component pulls nothing",
    about: "prop withSwipe",
    children: [unbuilt("Box", { "data-host": "" })],
    calls: 0,
    act: ({ at }) => {
      const host = at({ part: "body" }).querySelector("[data-host]");
      if (host === null) throw new Error("the body holds no host");
      const field = document.createElement("input");
      field.style.width = "50px";
      host.attachShadow({ mode: "open" }).append(field);
      const pull = pullOn(field);
      pull.to(-300, 0);
      pull.letGo();
    },
  }),
  closing({
    id: "Drawer.handle.pulls",
    says: "the bar of withHandle pulls the Drawer from the first move",
    about: "part handle",
    given: { withHandle: true },
    calls: 0,
    act: async ({ at }) => {
      const content = at({ part: "content" });
      const pull = pullOn(at({ part: "handle" }));
      pull.to(-3, 0);
      await vi.waitFor(() => expect(box(content).left, "pulled by 3").toBeCloseTo(-3, 0));
      pull.letGo();
    },
  }),
];

const swipes: readonly DrawerEntry[] = [
  {
    id: "Drawer.swipe.follows",
    says: "while it is pulled the content is under the finger with data-dragging and the overlay fades by how far it is, and let go it goes back",
    about: "part content",
    fixture: drawer({ size: 200, swipeThreshold: 0.9 }),
    assert: async ({ at }) => {
      const content = at({ part: "content" });
      const overlay = at({ part: "overlay" });
      await drawnUntil(
        () => !overlay.hasAttribute("data-starting-style"),
        "the overlay still stands where it starts",
      );
      const pull = pullOn(at({ part: "body" }));
      pull.to(-100, 0);
      await vi.waitFor(() => expect(box(content).left, "under the finger").toBeCloseTo(-100, 0));
      expect(content.hasAttribute("data-dragging"), "data-dragging").toBe(true);
      expect(Number(getComputedStyle(overlay).opacity), "the overlay").toBeCloseTo(0.5, 1);
      pull.letGo();
      await vi.waitFor(() => expect(box(content).left, "back").toBe(0));
      expect(content.hasAttribute("data-dragging"), "data-dragging once let go").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Drawer.swipe.scrolls-first",
    says: "a pull inside content that has room to scroll that way does not pull the Drawer",
    about: "part viewport",
    fixture: drawer(
      { size: 200, position: "bottom" },
      Array.from({ length: 400 }, () => "Line").join(" words "),
    ),
    assert: async ({ at }) => {
      const content = at({ part: "content" });
      const viewport = at({ part: "viewport" });
      viewport.scrollTop = 100;
      const scrolled = pullOn(viewport);
      scrolled.to(0, 40);
      expect(content.hasAttribute("data-dragging"), "while scrolled down").toBe(false);
      scrolled.letGo();
      viewport.scrollTop = 0;
      const atItsEnd = pullOn(viewport);
      atItsEnd.to(0, 40);
      await vi.waitFor(() =>
        expect(content.hasAttribute("data-dragging"), "at the top").toBe(true),
      );
      atItsEnd.cancel();
    },
    status: "holds",
  },
  {
    id: "Drawer.swipe.scrolls-all-first",
    says: "a pull inside a list at its top does not pull the Drawer while the content around the list is scrolled down",
    about: "part viewport",
    fixture: drawer({ size: 200, position: "bottom" }, [
      unbuilt("Box", { "data-list": "", h: 100, style: { overflow: "auto" } }, [
        unbuilt("Box", { h: 400 }, "List"),
      ]),
      unbuilt("Box", { h: 400 }, "More"),
    ]),
    assert: async ({ at }) => {
      const content = at({ part: "content" });
      const viewport = at({ part: "viewport" });
      const list = viewport.querySelector("[data-list]");
      if (list === null) throw new Error("the content holds no list");
      for (const [scrolled, pulls] of [
        [20, false],
        [0, true],
      ] as const) {
        viewport.scrollTop = scrolled;
        const pull = pullOn(list);
        pull.to(0, 30);
        await atRest();
        expect(content.hasAttribute("data-dragging"), `scrolled by ${scrolled}`).toBe(pulls);
        pull.cancel();
      }
    },
    status: "holds",
  },
];

const snapped = vi.fn();

const half = () => window.innerHeight / 2;

const snapPoints: readonly DrawerEntry[] = [
  {
    id: "Drawer.snap.heights",
    says: "a snap point up to 1 is a part of the page, a larger number is pixels, and a string is a percentage or pixels",
    about: "prop snapPoints",
    fixture: drawer({ position: "bottom", snapPoints: [0.5, 300, "25%", "200px"] }),
    assert: async ({ at, update }) => {
      const shown = () => window.innerHeight - box(at({ part: "content" })).top;
      for (const [activeSnapPoint, height] of [
        [0.5, half()],
        [300, 300],
        ["25%", half() / 2],
        ["200px", 200],
      ] as const) {
        update({ activeSnapPoint });
        await vi.waitFor(() => expect(shown(), `at ${activeSnapPoint}`).toBeCloseTo(height, 0));
      }
    },
    status: "holds",
  },
  {
    id: "Drawer.snap.controlled",
    says: "a Drawer given activeSnapPoint asks for the snap point it is pulled to and stays at its own",
    about: "prop activeSnapPoint",
    fixture: drawer({
      position: "bottom",
      snapPoints: [0.5, 1],
      activeSnapPoint: 0.5,
      onSnapPointChange: snapped,
    }),
    assert: async ({ at }) => {
      snapped.mockClear();
      const content = at({ part: "content" });
      await vi.waitFor(() => expect(box(content).top, "at a half").toBeCloseTo(half(), 0));
      const pull = pullOn(at({ part: "header" }));
      pull.to(0, -half() * 0.8);
      pull.letGo();
      expect(snapped.mock.calls, "asked").toEqual([[1]]);
      await vi.waitFor(() => expect(box(content).top, "still at a half").toBeCloseTo(half(), 0));
    },
    status: "holds",
  },
  {
    id: "Drawer.snap.default",
    says: "a Drawer opens at defaultActiveSnapPoint, and at its largest snap point without one",
    about: "prop defaultActiveSnapPoint",
    fixture: drawer({ position: "bottom", snapPoints: [0.5, 1], defaultActiveSnapPoint: 0.5 }),
    assert: async ({ at, update }) => {
      const top = () => box(at({ part: "content" })).top;
      await vi.waitFor(() => expect(top(), "at a half").toBeCloseTo(half(), 0));
      update({ defaultActiveSnapPoint: undefined, opened: false });
      update({ opened: true });
      await drawnUntil(() => Math.abs(top()) < 0.5, "the Drawer is not at its largest snap point");
    },
    status: "holds",
  },
  {
    id: "Drawer.snap.change",
    says: "onSnapPointChange runs with the snap point that the Drawer is pulled to, and not when it goes back to its own",
    about: "prop onSnapPointChange",
    fixture: drawer({
      position: "bottom",
      snapPoints: [0.5, 1],
      defaultActiveSnapPoint: 0.5,
      onSnapPointChange: snapped,
    }),
    assert: async ({ at }) => {
      snapped.mockClear();
      const content = at({ part: "content" });
      await vi.waitFor(() => expect(box(content).top, "at a half").toBeCloseTo(half(), 0));
      const little = pullOn(at({ part: "header" }));
      little.to(0, -20);
      little.letGo();
      expect(snapped, "after a little pull").not.toHaveBeenCalled();
      await vi.waitFor(() => expect(box(content).top, "back").toBeCloseTo(half(), 0));
      const far = pullOn(at({ part: "header" }));
      far.to(0, -half() * 0.8);
      far.letGo();
      expect(snapped.mock.calls, "after a long one").toEqual([[1]]);
      await vi.waitFor(() => expect(box(content).top, "at the whole page").toBeCloseTo(0, 0));
    },
    status: "holds",
  },
  {
    id: "Drawer.snap.keyboard",
    says: "with the on-screen keyboard open a snap point is a part of what the keyboard leaves, and a pull moves the edge from there",
    about: "prop snapPoints",
    fixture: drawer({ snapPoints: [0.5, 1], position: "bottom", withHandle: true }),
    assert: async ({ at, update }) => {
      const content = at({ part: "content" });
      const height = () => box(content).height;
      const left = window.innerHeight * 0.6;
      for (const [position, toward] of [
        ["bottom", 1],
        ["top", -1],
      ] as const) {
        update({ position, activeSnapPoint: 0.5 });
        await atRest();
        content.style.setProperty("--keyboard-inset", `${window.innerHeight * 0.4}px`);
        await vi.waitFor(() =>
          expect(height(), `half at the ${position}`).toBeCloseTo(left / 2, 0),
        );
        update({ activeSnapPoint: 1 });
        await vi.waitFor(() => expect(height(), `whole at the ${position}`).toBeCloseTo(left, 0));
        const pull = pullOn(at({ part: "handle" }));
        pull.to(0, 30 * toward);
        await vi.waitFor(() =>
          expect(height(), `pulled at the ${position}`).toBeCloseTo(left - 30, 0),
        );
        pull.cancel();
      }
    },
    status: "holds",
  },
  {
    id: "Drawer.snap.same-place",
    says: "a pull to another snap point that rests at the same place changes nothing",
    about: "prop onSnapPointChange",
    fixture: drawer({ position: "bottom", snapPoints: [5000, 1], onSnapPointChange: snapped }),
    assert: async ({ at }) => {
      snapped.mockClear();
      const content = at({ part: "content" });
      await vi.waitFor(() => expect(box(content).top, "at the whole page").toBeCloseTo(0, 0));
      const pull = pullOn(at({ part: "header" }));
      pull.to(0, 20);
      pull.letGo();
      expect(snapped, "calls").not.toHaveBeenCalled();
    },
    status: "holds",
  },
];

const dialog: readonly DrawerEntry[] = [
  {
    id: "Drawer.focus.scrolls",
    says: "a Drawer that holds no tab stop keeps focus on the area that scrolls, where the keyboard scrolls it",
    about: "part viewport",
    fixture: drawer({ opened: false, withCloseButton: false }, [
      unbuilt("Box", { component: "a" }, "No link"),
    ]),
    assert: async ({ at, update }) => {
      update({ opened: true });
      await vi.waitFor(() => expect(focused(), "opened").toBe(at({ part: "viewport" })));
      at({ part: "content" }).focus();
      expect(focused(), "after focus comes back to the dialog").toBe(at({ part: "viewport" }));
    },
    status: "holds",
  },
  {
    id: "Drawer.opened.shows",
    says: "opened shows the content and the overlay, and without it neither is shown",
    about: "prop opened",
    fixture: drawer({ opened: false, keepMounted: true, transitionProps: { duration: 0 } }),
    assert: async ({ at, update }) => {
      const shown = () => ["content", "overlay"].map((part) => isOpen(at({ part })));
      expect(shown(), "closed").toEqual([false, false]);
      update({ opened: true });
      await vi.waitFor(() => expect(shown(), "opened").toEqual([true, true]));
      update({ opened: false });
      await vi.waitFor(() => expect(shown(), "closed again").toEqual([false, false]));
    },
    status: "holds",
  },
  {
    id: "Drawer.focus.first",
    says: "opening moves focus to the first tab stop of the content",
    about: "prop trapFocus",
    fixture: drawer({ opened: false, withCloseButton: false }, [unbuilt("Button", {}, "First")]),
    assert: async ({ update }) => {
      update({ opened: true });
      await vi.waitFor(() => expect(focused()?.textContent, "focused").toBe("First"));
    },
    status: "holds",
  },
  {
    id: "Drawer.focus.shadow",
    says: "opening moves focus to a field inside a web component",
    about: "prop trapFocus",
    fixture: drawer({ opened: false, keepMounted: true, withCloseButton: false }, [
      unbuilt("Box", { "data-host": "" }),
    ]),
    assert: async ({ at, update }) => {
      const host = at({ part: "body" }).querySelector("[data-host]");
      if (host === null) throw new Error("the body holds no host");
      const field = document.createElement("input");
      host.attachShadow({ mode: "open" }).append(field);
      update({ opened: true });
      await vi.waitFor(() => expect(host.shadowRoot?.activeElement, "focused").toBe(field));
    },
    status: "holds",
  },
  {
    id: "Drawer.focus.returns",
    says: "closing gives focus back to where it was, and with returnFocus={false} it does not",
    about: "prop returnFocus",
    fixture: drawer({ opened: false, transitionProps: { duration: 0 } }),
    assert: async ({ update }) => {
      const before = document.createElement("button");
      document.body.append(before);
      try {
        for (const returnFocus of [true, false]) {
          before.focus();
          update({ returnFocus, opened: true });
          await vi.waitFor(() => expect(focused(), "inside").not.toBe(before));
          update({ opened: false });
          await atRest();
          expect(focused() === before, `with ${returnFocus}`).toBe(returnFocus);
        }
      } finally {
        before.remove();
      }
    },
    status: "holds",
  },
  {
    id: "Drawer.scroll.locked",
    says: "the page behind an open Drawer does not scroll, and with lockScroll={false} it does",
    about: "prop lockScroll",
    fixture: drawer(),
    assert: async ({ update }) => {
      await drawnUntil(scrollLocked, "the page still scrolls");
      update({ lockScroll: false });
      await vi.waitFor(() => expect(scrollLocked(), "with false").toBe(false));
    },
    status: "holds",
  },
];

export const drawerBehaviour: readonly DrawerEntry[] = [
  ...closings,
  ...swipes,
  ...snapPoints,
  ...dialog,
  closeGuardOutside("Drawer"),
];
