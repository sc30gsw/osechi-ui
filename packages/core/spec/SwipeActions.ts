import { expect, vi } from "vite-plus/test";
import { pullOn } from "#/spec/drawer-actions.ts";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type {
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: [
    "opened",
    "defaultOpened",
    "onChange",
    "rowDescription",
    "value",
    "onFullSwipe",
    "disabled",
    "side",
    "leftSection",
    "onRowLeaveEnd",
    "color",
  ],
  parts: ["root", "row", "content", "actions", "action"],
  variables: [],
  exports: [
    "SwipeActions.Row",
    "SwipeActions.Content",
    "SwipeActions.Actions",
    "SwipeActions.Action",
  ],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const members = [
  "SwipeActionsRow",
  "SwipeActionsContent",
  "SwipeActionsActions",
  "SwipeActionsAction",
] as const;

type Member = (typeof members)[number];

const nameOf = {
  SwipeActionsRow: "Row",
  SwipeActionsContent: "Content",
  SwipeActionsActions: "Actions",
  SwipeActionsAction: "Action",
} as const satisfies Record<Member, string>;

type Given = Readonly<Partial<Record<Member, Props>>>;

const width = 400;
const rowDescription = "Arrows show the actions";

const row = (value: string, given: Given = {}) =>
  unbuilt("SwipeActionsRow", { value, ...given.SwipeActionsRow }, [
    unbuilt("SwipeActionsContent", given.SwipeActionsContent ?? {}, [
      unbuilt("Link", { href: "#read" }, value),
    ]),
    unbuilt("SwipeActionsActions", { side: "end", ...given.SwipeActionsActions }, [
      unbuilt("SwipeActionsAction", { children: "Mute", ...given.SwipeActionsAction }),
      unbuilt("SwipeActionsAction", {}, "Delete"),
    ]),
  ]);

const listOf = (props: Props, given: Given = {}): Fixture =>
  unbuilt("SwipeActions", { rowDescription, ...props }, [
    unbuilt("SwipeActionsRow", { value: "Ann", ...given.SwipeActionsRow }, [
      unbuilt("SwipeActionsContent", given.SwipeActionsContent ?? {}, "Ann"),
      unbuilt("SwipeActionsActions", { side: "end", ...given.SwipeActionsActions }, [
        unbuilt("SwipeActionsAction", { leftSection: "×", ...given.SwipeActionsAction }, "Delete"),
      ]),
    ]),
  ]);

const inbox = (props: Props = {}, given: Given = {}): Fixture =>
  unbuilt("SwipeActions", { rowDescription, w: width, ...props }, [row("Ann", given), row("Ben")]);

const part = (of: Member) => ({ of, part: "root" }) as const;

const nth = ({ all }: Pick<Rendered, "all">, of: Member, index: number) => {
  const found = all(part(of))[index];
  if (found === undefined) throw new Error(`the page has no ${of} ${index}.`);
  return found;
};

const leftOf = (element: Element) => element.getBoundingClientRect().left;

const movedBy = (rendered: Rendered, index = 0) =>
  Math.round(
    leftOf(nth(rendered, "SwipeActionsContent", index)) -
      leftOf(nth(rendered, "SwipeActionsRow", index)),
  );

const areOpen = ({ all }: Rendered) =>
  all(part("SwipeActionsActions")).map((actions) => !actions.inert);

const clicks = (target: Element) =>
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));

const fingerOn = (rendered: Rendered, index = 0) => {
  const content = nth(rendered, "SwipeActionsContent", index);
  const finger = pullOn(content);
  return {
    to: (x: number, y = 0) => finger.to(x, y),
    letGo: () => {
      finger.letGo();
      clicks(content);
    },
  };
};

const pulls = (rendered: Rendered, x: number, index = 0) => {
  const finger = fingerOn(rendered, index);
  finger.to(x);
  finger.letGo();
};

const keys = (key: string, target: Element | null = document.activeElement) =>
  target?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

const opensOn = (value: string, side = "end") => ({ value, side });

const asks = vi.fn();
const runs = vi.fn();
const presses = vi.fn();

const quiet =
  (assert: Entry["assert"]): Entry["assert"] =>
  async (rendered) => {
    for (const spy of [asks, runs, presses]) spy.mockClear();
    await assert(rendered);
  };

const entry = (given: Omit<Entry, "status">): Entry => ({
  ...given,
  assert: quiet(given.assert),
  status: "holds",
});

const entries: readonly Entry[] = [
  entry({
    id: "SwipeActions.list.semantics",
    says: "it is a list of rows, and each row is one tab stop that a screen reader describes with rowDescription",
    about: "prop rowDescription",
    fixture: inbox(),
    assert: (rendered) => {
      expect(rendered.root.getAttribute("role")).toBe("list");
      const first = nth(rendered, "SwipeActionsRow", 0);
      expect(first.tagName).toBe("LI");
      expect(first.tabIndex).toBe(0);
      expect(first.ariaDescribedByElements?.map((each) => each.textContent)).toEqual([
        rowDescription,
      ]);
      expect(first.innerText).not.toContain(rowDescription);
      rendered.update({ rowDescription: "Pfeiltasten zeigen die Aktionen" });
      expect(first.ariaDescribedByElements?.map((each) => each.textContent)).toEqual([
        "Pfeiltasten zeigen die Aktionen",
      ]);
    },
  }),
  entry({
    id: "SwipeActions.list.default-opened",
    says: "defaultOpened shows the actions of one row at first, and every other row keeps its own out of reach",
    about: "prop defaultOpened",
    fixture: inbox({ defaultOpened: opensOn("Ben") }),
    assert: async (rendered) => {
      expect(areOpen(rendered)).toEqual([false, true]);
      const actions = nth(rendered, "SwipeActionsActions", 1).getBoundingClientRect().width;
      await vi.waitFor(() => expect(movedBy(rendered, 1)).toBe(-Math.round(actions)));
      expect(computed(nth(rendered, "SwipeActionsActions", 0), "visibility")).toBe("hidden");
    },
  }),
  entry({
    id: "SwipeActions.list.opened",
    says: "opened holds the open row, and a pull only asks for another one",
    about: "prop opened",
    fixture: inbox({ opened: null, onChange: asks }),
    assert: (rendered) => {
      pulls(rendered, -120);
      expect(asks.mock.calls).toEqual([[opensOn("Ann")]]);
      expect(areOpen(rendered), "the app gives nothing").toEqual([false, false]);
      rendered.update({ opened: opensOn("Ann") });
      expect(areOpen(rendered), "the app opens it").toEqual([true, false]);
      rendered.update({ opened: null });
      expect(areOpen(rendered), "the app closes it").toEqual([false, false]);
    },
  }),
  entry({
    id: "SwipeActions.row.value",
    says: "value names the row in opened, also when the row is given another one",
    about: "prop value",
    fixture: inbox({ opened: opensOn("Ann") }),
    assert: (rendered) => {
      expect(areOpen(rendered)).toEqual([true, false]);
      rendered.update({ value: "Cem" }, 1);
      expect(areOpen(rendered), "Ann is no row now").toEqual([false, false]);
      rendered.update({ opened: opensOn("Cem") });
      expect(areOpen(rendered), "the app opens Cem").toEqual([true, false]);
    },
  }),
  entry({
    id: "SwipeActions.row.value-with-opened",
    says: "a row is open when it takes the name that opened gets at the same time",
    about: "prop value",
    fixture: inbox({ opened: opensOn("Ann") }),
    assert: async (rendered) => {
      rendered.update({ opened: opensOn("Cem") });
      rendered.update({ value: "Cem" }, 1);
      await vi.waitFor(() => expect(areOpen(rendered)).toEqual([true, false]));
    },
  }),
  entry({
    id: "SwipeActions.row.value-of-objects",
    says: "a row may take a name that every object has, such as constructor",
    about: "prop value",
    fixture: inbox({}, { SwipeActionsRow: { value: "constructor" } }),
    assert: (rendered) => {
      expect(movedBy(rendered)).toBe(0);
    },
  }),
  entry({
    id: "SwipeActions.list.hidden-at-first",
    says: "a list that is hidden at first shows its open row when it appears",
    about: "prop opened",
    fixture: inbox({ opened: opensOn("Ann"), display: "none" }),
    assert: async (rendered) => {
      rendered.update({ display: undefined });
      await vi.waitFor(() => expect(areOpen(rendered)).toEqual([true, false]));
    },
  }),
  entry({
    id: "SwipeActions.action.label-change",
    says: "an open row follows the width of its actions",
    about: "part action",
    fixture: inbox({ defaultOpened: opensOn("Ann") }),
    assert: async (rendered) => {
      const actions = nth(rendered, "SwipeActionsActions", 0);
      const before = actions.offsetWidth;
      rendered.update({ children: "Mute this conversation" }, 5);
      expect(actions.offsetWidth).toBeGreaterThan(before);
      await vi.waitFor(() =>
        expect(Math.abs(movedBy(rendered) + actions.offsetWidth)).toBeLessThanOrEqual(1),
      );
    },
  }),
  entry({
    id: "SwipeActions.pull.second-finger",
    says: "a second finger on another row changes nothing for the row that is pulled",
    about: "prop onFullSwipe",
    fixture: inbox({}, { SwipeActionsRow: { onFullSwipe: runs } }),
    media: { reducedMotion: true },
    assert: (rendered) => {
      const finger = fingerOn(rendered);
      nth(rendered, "SwipeActionsContent", 1).dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          isPrimary: false,
          pointerId: 2,
          pointerType: "touch",
        }),
      );
      finger.to(-300);
      finger.letGo();
      expect(runs.mock.calls).toEqual([["end"]]);
    },
  }),
  entry({
    id: "SwipeActions.content.native-drag",
    says: "a link in a row that can be pulled is not dragged out of it, unless the app makes it draggable or the row is switched off",
    about: "part content",
    fixture: inbox(),
    assert: (rendered) => {
      const link = nth(rendered, "SwipeActionsContent", 0).querySelector("a");
      const starts = (type: string) =>
        link?.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
      expect(starts("dragstart"), "a drag").toBe(false);
      expect(starts("selectstart"), "a selection").toBe(false);
      link?.setAttribute("draggable", "true");
      expect(starts("dragstart"), "the app's own").toBe(true);
      link?.removeAttribute("draggable");
      rendered.update({ disabled: true }, 1);
      expect(starts("dragstart"), "switched off").toBe(true);
    },
  }),
  ...members.map((name) =>
    entry({
      id: `SwipeActions.${nameOf[name].toLowerCase()}.export` as ContractId,
      says: `SwipeActions.${nameOf[name]} is the exported ${name}`,
      about: `export SwipeActions.${nameOf[name]}`,
      fixture: inbox(),
      assert: ({ exports }) => {
        const { SwipeActions } = exports;
        expect(Reflect.get(Object(SwipeActions), nameOf[name])).toBe(exports[name]);
      },
    }),
  ),
  entry({
    id: "SwipeActions.list.one-open",
    says: "onChange hears of the row and the side a pull opens, and a pull of another row closes the first",
    about: "prop onChange",
    fixture: inbox({ onChange: asks }),
    assert: (rendered) => {
      pulls(rendered, -120);
      expect(areOpen(rendered)).toEqual([true, false]);
      pulls(rendered, -120, 1);
      expect(areOpen(rendered)).toEqual([false, true]);
      expect(asks.mock.calls).toEqual([[opensOn("Ann")], [null], [opensOn("Ben")]]);
    },
  }),
  entry({
    id: "SwipeActions.pull.short",
    says: "a pull by less than half of the actions lets the row go back, and a pull up or down moves nothing",
    about: "part content",
    fixture: inbox({ onChange: asks }),
    assert: (rendered) => {
      pulls(rendered, -40);
      const finger = fingerOn(rendered);
      finger.to(-20, 90);
      expect(movedBy(rendered), "while it is pulled down").toBe(0);
      finger.letGo();
      expect(asks).not.toHaveBeenCalled();
      expect(areOpen(rendered)).toEqual([false, false]);
    },
  }),
  entry({
    id: "SwipeActions.content.press",
    says: "a link in a closed row works, and a press on an open row closes it and does not reach the link",
    about: "part content",
    fixture: inbox(
      { defaultOpened: opensOn("Ann") },
      { SwipeActionsContent: { onClick: presses } },
    ),
    assert: (rendered) => {
      const link = nth(rendered, "SwipeActionsContent", 0).querySelector("a");
      if (link === null) throw new Error("the row has no link.");
      link.addEventListener("click", (event) => event.preventDefault());
      const press = () => {
        pullOn(link).letGo();
        clicks(link);
      };
      press();
      expect(areOpen(rendered), "the first press").toEqual([false, false]);
      expect(presses).not.toHaveBeenCalled();
      press();
      expect(presses, "the second press").toHaveBeenCalledTimes(1);
    },
  }),
  entry({
    id: "SwipeActions.row.full-swipe",
    says: "a pull past most of the row takes it out of the list, then calls onFullSwipe with its side, and a row the app keeps comes back",
    about: "prop onFullSwipe",
    fixture: inbox(
      {},
      { SwipeActionsRow: { onFullSwipe: runs }, SwipeActionsContent: { p: "md" } },
    ),
    assert: async (rendered) => {
      const first = nth(rendered, "SwipeActionsRow", 0);
      const height = first.offsetHeight;
      runs.mockImplementation(() => presses(first.offsetHeight));
      pulls(rendered, -300);
      expect(runs, "while the row leaves").not.toHaveBeenCalled();
      await vi.waitFor(() => expect(runs.mock.calls).toEqual([["end"]]));
      expect(presses.mock.calls, "its height when the action runs").toEqual([[0]]);
      await vi.waitFor(() => expect(first.offsetHeight).toBe(height));
      await vi.waitFor(() => expect(movedBy(rendered)).toBe(0));
    },
  }),
  entry({
    id: "SwipeActions.row.full-swipe-undone",
    says: "the main action covers the others while the pull is past most of the row, and a pull back calls nothing",
    about: "prop onFullSwipe",
    fixture: inbox({}, { SwipeActionsRow: { onFullSwipe: runs } }),
    media: { reducedMotion: true },
    assert: async (rendered) => {
      const main = nth(rendered, "SwipeActionsAction", 1);
      const covers = () => Number.parseFloat(getComputedStyle(main, "::after").width) >= width;
      const finger = fingerOn(rendered);
      finger.to(-200);
      await vi.waitFor(() => expect(movedBy(rendered)).toBe(-200));
      expect(covers(), "not far enough").toBe(false);
      finger.to(-300);
      await vi.waitFor(() => expect(covers(), "past most of the row").toBe(true));
      finger.to(-200);
      await vi.waitFor(() => expect(covers(), "pulled back").toBe(false));
      finger.letGo();
      expect(areOpen(rendered)).toEqual([true, false]);
      expect(runs).not.toHaveBeenCalled();
    },
  }),
  entry({
    id: "SwipeActions.row.no-full-swipe",
    says: "without onFullSwipe the longest pull only opens the row",
    about: "prop onFullSwipe",
    fixture: inbox(),
    assert: (rendered) => {
      pulls(rendered, -350);
      expect(areOpen(rendered)).toEqual([true, false]);
      expect(nth(rendered, "SwipeActionsRow", 0).hasAttribute("data-leaving")).toBe(false);
    },
  }),
  entry({
    id: "SwipeActions.row.reduced-motion",
    says: "with reduced motion a full pull calls onFullSwipe at once",
    about: "prop onFullSwipe",
    fixture: inbox({}, { SwipeActionsRow: { onFullSwipe: runs } }),
    media: { reducedMotion: true },
    assert: (rendered) => {
      pulls(rendered, -300);
      expect(runs.mock.calls).toEqual([["end"]]);
    },
  }),
  entry({
    id: "SwipeActions.row.disabled",
    says: "a disabled row takes no pull and no tab stop, closes when it is switched off and opens again when it is switched on",
    about: "prop disabled",
    fixture: inbox({ defaultOpened: opensOn("Ann") }, { SwipeActionsRow: { onFullSwipe: runs } }),
    assert: (rendered) => {
      const first = nth(rendered, "SwipeActionsRow", 0);
      rendered.update({ disabled: true }, 1);
      expect(areOpen(rendered), "switched off").toEqual([false, false]);
      expect(first.hasAttribute("tabindex")).toBe(false);
      expect(first.hasAttribute("aria-describedby")).toBe(false);
      pulls(rendered, -300);
      expect(areOpen(rendered), "a pull").toEqual([false, false]);
      expect(runs).not.toHaveBeenCalled();
      rendered.update({ disabled: false }, 1);
      expect(areOpen(rendered), "switched on").toEqual([true, false]);
    },
  }),
  entry({
    id: "SwipeActions.row.disabled-focus",
    says: "a row that is switched off while one of its actions has the focus gives it to the next row",
    about: "prop disabled",
    fixture: inbox({ defaultOpened: opensOn("Ann") }),
    assert: (rendered) => {
      nth(rendered, "SwipeActionsAction", 0).focus();
      rendered.update({ disabled: true }, 1);
      expect(document.activeElement).toBe(nth(rendered, "SwipeActionsRow", 1));
    },
  }),
  entry({
    id: "SwipeActions.keys.arrows",
    says: "on a row the left arrow shows the actions of its end and focuses the first, the arrows move between them, and Escape closes them and focuses the row",
    about: "part row",
    fixture: inbox(),
    assert: (rendered) => {
      const first = nth(rendered, "SwipeActionsRow", 0);
      const [mute, remove] = [0, 1].map((index) => nth(rendered, "SwipeActionsAction", index));
      first.focus();
      keys("ArrowLeft");
      expect(areOpen(rendered)).toEqual([true, false]);
      expect(document.activeElement).toBe(mute);
      keys("ArrowRight");
      expect(document.activeElement).toBe(remove);
      keys("ArrowLeft");
      keys("ArrowLeft");
      expect(areOpen(rendered), "past the first").toEqual([false, false]);
      expect(document.activeElement).toBe(first);
      keys("ArrowLeft");
      keys("Escape");
      expect(areOpen(rendered), "Escape").toEqual([false, false]);
      expect(document.activeElement).toBe(first);
    },
  }),
  entry({
    id: "SwipeActions.keys.in-content",
    says: "an arrow pressed in the content of a row, as in a field, opens nothing",
    about: "part content",
    fixture: inbox(),
    assert: (rendered) => {
      keys("ArrowLeft", nth(rendered, "SwipeActionsContent", 0).querySelector("a"));
      expect(areOpen(rendered)).toEqual([false, false]);
    },
  }),
  entry({
    id: "SwipeActions.actions.side",
    says: "the actions of the start sit at the left and show when the row is pulled to the right, and right to left swaps the sides",
    about: "prop side",
    fixture: inbox({}, { SwipeActionsActions: { side: "start" } }),
    assert: (rendered) => {
      const first = nth(rendered, "SwipeActionsRow", 0);
      const actions = nth(rendered, "SwipeActionsActions", 0);
      expect(leftOf(actions)).toBeCloseTo(leftOf(first), 0);
      pulls(rendered, -120);
      expect(areOpen(rendered), "to the left").toEqual([false, false]);
      pulls(rendered, 120);
      expect(areOpen(rendered), "to the right").toEqual([true, false]);
      rendered.root.dir = "rtl";
      rendered.update({ opened: null });
      rendered.update({ opened: undefined });
      expect(actions.getBoundingClientRect().right, "right to left").toBeCloseTo(
        first.getBoundingClientRect().right,
        0,
      );
      pulls(rendered, -120);
      expect(areOpen(rendered), "right to left, to the left").toEqual([true, false]);
    },
  }),
  entry({
    id: "SwipeActions.action.sections",
    says: "leftSection stands before the children, and aria-label names an action that shows an icon alone",
    about: "prop leftSection",
    fixture: unbuilt("SwipeActions", { rowDescription, defaultOpened: opensOn("Ann") }, [
      unbuilt("SwipeActionsRow", { value: "Ann" }, [
        unbuilt("SwipeActionsActions", { side: "end" }, [
          unbuilt("SwipeActionsAction", { leftSection: "×" }, "Mute"),
          unbuilt("SwipeActionsAction", { "aria-label": "Delete" }, "×"),
        ]),
      ]),
    ]),
    assert: (rendered) => {
      const [mute, remove] = [0, 1].map((index) => nth(rendered, "SwipeActionsAction", index));
      expect(mute?.textContent).toBe("×Mute");
      expect(mute?.ariaLabel).toBeNull();
      expect(remove?.textContent).toBe("×");
      expect(remove?.ariaLabel).toBe("Delete");
      expect(rendered.all({ of: "SwipeActionsAction", part: "section" })).toHaveLength(1);
    },
  }),
  entry({
    id: "SwipeActions.action.press",
    says: "a press on an action calls its onClick and closes the row, unless the handler prevents it",
    about: "part action",
    fixture: inbox({ defaultOpened: opensOn("Ann") }, { SwipeActionsAction: { onClick: presses } }),
    assert: (rendered) => {
      const mute = nth(rendered, "SwipeActionsAction", 0);
      presses.mockImplementationOnce((event: Event) => event.preventDefault());
      clicks(mute);
      expect(areOpen(rendered), "prevented").toEqual([true, false]);
      clicks(mute);
      expect(areOpen(rendered)).toEqual([false, false]);
      expect(presses).toHaveBeenCalledTimes(2);
    },
  }),
  entry({
    id: "SwipeActions.action.row-leave",
    says: "a press on an action with onRowLeaveEnd takes the row out of the list, then calls it, and a row the app keeps comes back",
    about: "prop onRowLeaveEnd",
    fixture: inbox(
      { defaultOpened: opensOn("Ann"), onChange: asks },
      { SwipeActionsAction: { onRowLeaveEnd: runs, onClick: presses } },
    ),
    assert: async (rendered) => {
      const first = nth(rendered, "SwipeActionsRow", 0);
      const mute = nth(rendered, "SwipeActionsAction", 0);
      const height = first.offsetHeight;
      const heights: number[] = [];
      presses.mockImplementationOnce((event: Event) => event.preventDefault());
      clicks(mute);
      expect(first.hasAttribute("data-leaving"), "prevented").toBe(false);
      runs.mockImplementation(() => heights.push(first.offsetHeight));
      clicks(mute);
      expect(first.hasAttribute("data-leaving"), "pressed").toBe(true);
      expect(asks.mock.calls).toEqual([[null]]);
      expect(runs, "while the row leaves").not.toHaveBeenCalled();
      await vi.waitFor(() => expect(heights, "when it is called").toEqual([0]));
      await vi.waitFor(() => expect(first.offsetHeight).toBe(height));
      expect(areOpen(rendered)).toEqual([false, false]);
    },
  }),
  entry({
    id: "SwipeActions.action.row-leave-side",
    says: "the row leaves toward the side away from the pressed action, also when it reads right to left, and only the main action covers the others",
    about: "prop onRowLeaveEnd",
    fixture: inbox(
      { defaultOpened: opensOn("Ann") },
      { SwipeActionsAction: { onRowLeaveEnd: runs } },
    ),
    assert: async (rendered) => {
      const content = nth(rendered, "SwipeActionsContent", 0);
      const actions = nth(rendered, "SwipeActionsActions", 0);
      const way = () => content.style.getPropertyValue("--swipe-x");
      clicks(nth(rendered, "SwipeActionsAction", 0));
      expect(way()).toBe("-100%");
      expect(actions.hasAttribute("data-full")).toBe(false);
      await vi.waitFor(() => expect(runs).toHaveBeenCalledTimes(1));
      rendered.update({ onRowLeaveEnd: runs }, 6);
      keys("ArrowLeft", nth(rendered, "SwipeActionsRow", 0));
      clicks(nth(rendered, "SwipeActionsAction", 1));
      expect(actions.hasAttribute("data-full"), "the main action").toBe(true);
      await vi.waitFor(() => expect(runs).toHaveBeenCalledTimes(2));
      rendered.root.dir = "rtl";
      keys("ArrowRight", nth(rendered, "SwipeActionsRow", 0));
      clicks(nth(rendered, "SwipeActionsAction", 0));
      expect(way(), "right to left").toBe("100%");
      await vi.waitFor(() => expect(runs).toHaveBeenCalledTimes(3));
    },
  }),
  entry({
    id: "SwipeActions.action.row-leave-reduced-motion",
    says: "with reduced motion a press on an action with onRowLeaveEnd calls it at once",
    about: "prop onRowLeaveEnd",
    fixture: inbox(
      { defaultOpened: opensOn("Ann") },
      { SwipeActionsAction: { onRowLeaveEnd: runs } },
    ),
    media: { reducedMotion: true },
    assert: (rendered) => {
      clicks(nth(rendered, "SwipeActionsAction", 0));
      expect(runs).toHaveBeenCalledTimes(1);
    },
  }),
  entry({
    id: "SwipeActions.action.alone",
    says: "the only action of a side leaves the content of an open row in sight",
    about: "part action",
    fixture: listOf({ w: width, defaultOpened: opensOn("Ann") }),
    media: { reducedMotion: true },
    assert: (rendered) => {
      const content = nth(rendered, "SwipeActionsContent", 0);
      const { left, top, height } = nth(rendered, "SwipeActionsRow", 0).getBoundingClientRect();
      const seen = document.elementFromPoint(left + width / 2, top + height / 2);
      expect(content.contains(seen)).toBe(true);
    },
  }),
  entry({
    id: "SwipeActions.action.size",
    says: "the press area of an action is at least 44 by 44 pixels",
    about: "part action",
    fixture: inbox(),
    assert: (rendered) => {
      const { width: wide, height } = nth(
        rendered,
        "SwipeActionsAction",
        0,
      ).getBoundingClientRect();
      expect(wide).toBeGreaterThanOrEqual(44);
      expect(height).toBeGreaterThanOrEqual(44);
    },
  }),
  entry({
    id: "SwipeActions.action.icon-centre",
    says: "an icon that stands alone as the children lies in the middle of the action",
    about: "part action",
    fixture: inbox(),
    assert: (rendered) => {
      const label = rendered.all({ of: "SwipeActionsAction", part: "label" })[0];
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("height", "20");
      label?.replaceChildren(icon);
      const middle = (element: Element) => {
        const { top, height } = element.getBoundingClientRect();
        return top + height / 2;
      };
      const action = nth(rendered, "SwipeActionsAction", 0);
      expect(Math.abs(middle(icon) - middle(action))).toBeLessThan(0.5);
    },
  }),
  entry({
    id: "SwipeActions.action.color",
    says: "color fills an action with a palette or with any CSS colour",
    about: "prop color",
    fixture: inbox(),
    assert: (rendered) => {
      const mute = nth(rendered, "SwipeActionsAction", 0);
      const plain = computed(mute, "background-color");
      rendered.update({ color: "green" }, 5);
      expect(computed(mute, "background-color"), "a palette").not.toBe(plain);
      rendered.update({ color: "rgb(1, 2, 3)" }, 5);
      expect(computed(mute, "background-color"), "a colour").toBe("rgb(1, 2, 3)");
    },
  }),
  entry({
    id: "SwipeActions.list.axe",
    says: "an open row breaks no rule of axe",
    about: "every part",
    fixture: inbox({ "aria-label": "Inbox", defaultOpened: opensOn("Ann") }),
    assert: async (rendered) => {
      expect(await rendered.axe()).toEqual([]);
    },
  }),
];

const statuses = { ...layoutStatuses, "static classes": "holds", renderRoot: undefined } as const;

const memberReference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const memberStatuses = {
  ...statuses,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const sdkStatuses = {
  ...memberStatuses,
  "mod over the component's data attributes": undefined,
} as const;

const referenceOf = {
  SwipeActionsRow: { ...memberReference, stateFromTheSdk: true },
  SwipeActionsContent: { ...memberReference, stateFromTheSdk: true },
  SwipeActionsActions: { ...memberReference, stateFromTheSdk: true },
  SwipeActionsAction: { ...memberReference, parts: ["root", "inner", "section", "label"] },
} as const satisfies Record<Member, Reference>;

const whole = memberSuite({
  component: "SwipeActions",
  id: (area) => `SwipeActions.${area}` as ContractId,
  reference,
  fixture: (props) => listOf(props),
  statuses: memberStatuses,
});

const memberSuites = members.flatMap((name): MemberEntry[] => [
  ...memberSuite({
    component: name,
    id: (area) => `SwipeActions.${nameOf[name].toLowerCase()}-${area}` as ContractId,
    reference: referenceOf[name],
    fixture: (props) => listOf({}, { [name]: props }),
    statuses: name === "SwipeActionsAction" ? memberStatuses : sdkStatuses,
  }).map((each) => onMember(name, members, each)),
  outsideItsRoot(
    name,
    `SwipeActions.${nameOf[name]}`,
    "SwipeActions",
    `SwipeActions.${nameOf[name].toLowerCase()}-context.outside` as ContractId,
  ),
]);

const membersCarry: MemberEntry = {
  id: "SwipeActions.members.styles-api",
  says: "SwipeActions: classes and styles reach its members by name, and unstyled takes their look off",
  about: "every part",
  fixture: listOf({
    classes: { row: "a-row", content: "a-content", actions: "some-actions", action: "an-action" },
    styles: { content: { opacity: "0.3" } },
  }),
  assert: (rendered) => {
    const at = (of: Member) => nth(rendered, of, 0);
    expect(at("SwipeActionsRow").classList.contains("a-row"), "row").toBe(true);
    expect(at("SwipeActionsContent").classList.contains("a-content"), "content").toBe(true);
    expect(at("SwipeActionsActions").classList.contains("some-actions"), "actions").toBe(true);
    expect(at("SwipeActionsAction").classList.contains("an-action"), "action").toBe(true);
    expect(computed(at("SwipeActionsContent"), "opacity"), "styles.content").toBe("0.3");
    rendered.update({ unstyled: true });
    expect(computed(at("SwipeActionsRow"), "display"), "unstyled").toBe("list-item");
  },
  status: "holds",
};

export const swipeActionsSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...entries, ...whole, ...memberSuites, membersCarry],
};
