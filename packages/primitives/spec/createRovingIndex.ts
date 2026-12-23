import { expect } from "vite-plus/test";
import { placed } from "#/spec/focus-page.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { RovingIndexOptions, RovingItemInput } from "#/src/index.ts";

type Page = Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">;

function group(
  { library, mount, flush }: Page,
  options: RovingIndexOptions,
  handlers: Omit<RovingItemInput, "index"> = {},
) {
  const calls: number[] = [];
  const roving = mount(() =>
    library.createRovingIndex({ onFocusChange: (index) => calls.push(index), ...options }),
  );
  const host = placed("div");
  const buttons: HTMLButtonElement[] = [];
  const add = () => {
    const index = buttons.length;
    const button = placed("button", host);
    const props = () => roving.getItemProps({ index, ...handlers });
    props().ref(button);
    button.addEventListener("click", (event) => props().onClick(event));
    button.addEventListener("keydown", (event) => props().onKeyDown(event));
    buttons.push(button);
  };
  const press = (from: number, key: string, init: KeyboardEventInit = {}) => {
    buttons[from].focus();
    const event = new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    buttons[from].dispatchEvent(event);
    flush();
    return buttons.findIndex((button) => button === document.activeElement);
  };
  const tabStops = () =>
    buttons.flatMap((_, index) => (roving.getItemProps({ index }).tabindex === 0 ? [index] : []));
  const fill = (count: number) => {
    while (buttons.length < count) add();
  };
  return { ...roving, calls, buttons, press, tabStops, fill };
}

function filled(
  env: Page,
  count: number,
  options: Partial<RovingIndexOptions> = {},
  handlers: Omit<RovingItemInput, "index"> = {},
) {
  const made = group(env, { total: count, ...options }, handlers);
  made.fill(count);
  return made;
}

const oneOf =
  (...disabled: number[]) =>
  (index: number) =>
    disabled.includes(index);

export const createRovingIndexSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createRovingIndex.initial.first-enabled",
      says: "gives tabindex 0 to the first item that is not disabled, and -1 to every other",
      status: "holds",
      env: "browser",
      check: (env) => {
        expect(filled(env, 3).tabStops()).toEqual([0]);
        const { getItemProps } = filled(env, 3, { isItemDisabled: oneOf(0) });
        expect([0, 1, 2].map((index) => getItemProps({ index }).tabindex)).toEqual([-1, 0, -1]);
        expect(filled(env, 2, { isItemDisabled: () => true }).tabStops()).toEqual([0]);
      },
    },
    {
      id: "createRovingIndex.initial.initial-index",
      says: "starts at initialIndex, read once",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [initialIndex, setInitialIndex] = env.createSignal(2);
        const { tabStops } = filled(env, 3, { initialIndex });
        setInitialIndex(1);
        env.flush();
        expect(tabStops()).toEqual([2]);
      },
    },
    {
      id: "createRovingIndex.index.click-and-request",
      says: "a click on an item and setFocusedIndex move the tab stop and call onFocusChange, and setFocusedIndex leaves focus where it is",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { buttons, tabStops, setFocusedIndex, calls } = filled(env, 3);
        buttons[2].click();
        env.flush();
        expect(tabStops()).toEqual([2]);
        const before = document.activeElement;
        setFocusedIndex(1);
        env.flush();
        expect([tabStops(), calls]).toEqual([[1], [2, 1]]);
        expect(document.activeElement).toBe(before);
      },
    },
    {
      id: "createRovingIndex.index.unchanged-calls-nothing",
      says: "a request for the current index calls nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { buttons, setFocusedIndex, calls } = filled(env, 3);
        buttons[0].click();
        setFocusedIndex(0);
        env.flush();
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createRovingIndex.index.controlled",
      says: "keeps focusedIndex while it reads a number, leaves each request to onFocusChange, and follows a consumer that writes it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [focusedIndex, setFocusedIndex] = env.createSignal<number | undefined>(1);
        const { tabStops, press, calls } = filled(env, 3, { focusedIndex });
        expect([press(1, "ArrowRight"), tabStops(), calls]).toEqual([2, [1], [2]]);
        setFocusedIndex(2);
        env.flush();
        expect(tabStops()).toEqual([2]);
      },
    },
    {
      id: "createRovingIndex.items.total-falls",
      says: "moves the tab stop to the last item that is not disabled when total falls to the index or below it, calls onFocusChange, and keeps the index of an empty group",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [total, setTotal] = env.createSignal(5);
        const { focusedIndex, calls, fill } = group(env, {
          total,
          initialIndex: 4,
          isItemDisabled: oneOf(2),
        });
        fill(5);
        setTotal(3);
        env.flush();
        expect([focusedIndex(), calls]).toEqual([1, [1]]);
        setTotal(0);
        env.flush();
        expect([focusedIndex(), calls]).toEqual([1, [1]]);
      },
    },
    {
      id: "createRovingIndex.items.current-disabled",
      says: "moves the tab stop to the first item that is not disabled when the item at the index is disabled, and calls onFocusChange",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [disabled, setDisabled] = env.createSignal<number | undefined>(undefined);
        const { focusedIndex, calls } = filled(env, 3, {
          initialIndex: 1,
          isItemDisabled: (index) => disabled() === index,
        });
        setDisabled(1);
        env.flush();
        expect([focusedIndex(), calls]).toEqual([0, [0]]);
      },
    },
    {
      id: "createRovingIndex.items.controlled-keeps-a-tab-stop",
      says: "keeps a tab stop on an item that is not disabled when a controlled index points at a disabled or a missing one, and calls onFocusChange with it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [focusedIndex, setFocusedIndex] = env.createSignal<number | undefined>(1);
        const { tabStops, calls } = filled(env, 3, { focusedIndex, isItemDisabled: oneOf(1) });
        expect([tabStops(), calls]).toEqual([[0], [0]]);
        setFocusedIndex(9);
        env.flush();
        expect([tabStops(), calls]).toEqual([[2], [0, 2]]);
      },
    },
    {
      id: "createRovingIndex.keys.horizontal",
      says: "by default the right and left arrow keys move focus and the tab stop, and the up and down ones are left to the page",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { press, tabStops } = filled(env, 3);
        expect([press(0, "ArrowRight"), tabStops()]).toEqual([1, [1]]);
        expect(press(1, "ArrowLeft")).toBe(0);
        expect([press(1, "ArrowDown"), press(1, "ArrowUp"), press(1, "x")]).toEqual([1, 1, 1]);
      },
    },
    {
      id: "createRovingIndex.keys.vertical-and-both",
      says: "with orientation vertical only the up and down arrow keys move, and with both all four",
      status: "holds",
      env: "browser",
      check: (env) => {
        const arrows = ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"];
        const vertical = filled(env, 3, { orientation: "vertical" });
        expect(arrows.map((key) => vertical.press(1, key))).toEqual([2, 0, 1, 1]);
        const both = filled(env, 3, { orientation: "both" });
        expect(arrows.map((key) => both.press(1, key))).toEqual([2, 0, 2, 0]);
      },
    },
    {
      id: "createRovingIndex.keys.right-to-left",
      says: "with dir rtl the left arrow key moves forward and the right one back, in a list and in the row of a grid",
      status: "holds",
      env: "browser",
      check: (env) => {
        const list = filled(env, 3, { dir: "rtl" });
        expect([list.press(1, "ArrowLeft"), list.press(1, "ArrowRight")]).toEqual([2, 0]);
        const grid = filled(env, 9, { dir: "rtl", columns: 3 });
        expect([grid.press(4, "ArrowLeft"), grid.press(4, "ArrowRight")]).toEqual([5, 3]);
      },
    },
    {
      id: "createRovingIndex.keys.loop",
      says: "goes round at the ends of a list, and stops there with loop false",
      status: "holds",
      env: "browser",
      check: (env) => {
        const round = filled(env, 3);
        expect([round.press(2, "ArrowRight"), round.press(0, "ArrowLeft")]).toEqual([0, 2]);
        const ends = filled(env, 3, { loop: false });
        expect([ends.press(2, "ArrowRight"), ends.press(0, "ArrowLeft")]).toEqual([2, 0]);
      },
    },
    {
      id: "createRovingIndex.keys.skips-disabled",
      says: "steps over disabled items, round the end too, and stays when no other item is enabled",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { press } = filled(env, 5, { isItemDisabled: oneOf(0, 2, 4) });
        expect([press(1, "ArrowRight"), press(3, "ArrowRight"), press(1, "ArrowLeft")]).toEqual([
          3, 1, 3,
        ]);
        const alone = filled(env, 3, { isItemDisabled: oneOf(0, 2) });
        expect([alone.press(1, "ArrowRight"), alone.press(1, "ArrowLeft")]).toEqual([1, 1]);
      },
    },
    {
      id: "createRovingIndex.keys.home-and-end",
      says: "Home and End go to the first and the last item that is not disabled, and to the first item when all are",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { press } = filled(env, 5, { isItemDisabled: oneOf(0, 4) });
        expect([press(2, "Home"), press(2, "End")]).toEqual([1, 3]);
        const allOff = filled(env, 3, { isItemDisabled: () => true });
        expect([allOff.press(2, "Home"), allOff.press(2, "End")]).toEqual([0, 0]);
      },
    },
    {
      id: "createRovingIndex.keys.default-and-propagation",
      says: "prevents the default and stops the propagation of a key that moves focus, and of no other",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { press } = filled(env, 2, { loop: false });
        const reached = env.record(document.body, "keydown");
        press(0, "ArrowRight");
        press(1, "ArrowRight");
        expect(reached.map(({ defaultPrevented }) => defaultPrevented)).toEqual([false]);
      },
    },
    {
      id: "createRovingIndex.grid.row",
      says: "with columns the left and right arrow keys stay in the row, step over disabled items and stop at its ends",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { press } = filled(env, 8, { columns: 4, isItemDisabled: oneOf(1, 6, 7) });
        expect([press(0, "ArrowRight"), press(2, "ArrowLeft")]).toEqual([2, 0]);
        expect([press(3, "ArrowRight"), press(4, "ArrowLeft")]).toEqual([3, 4]);
        expect(press(5, "ArrowRight")).toBe(5);
      },
    },
    {
      id: "createRovingIndex.grid.column",
      says: "with columns the up and down arrow keys stay in the column, step over disabled items and stop at its ends, a short last row included",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { press } = filled(env, 11, { columns: 3, isItemDisabled: oneOf(4) });
        expect([press(1, "ArrowDown"), press(7, "ArrowUp")]).toEqual([7, 1]);
        expect([press(0, "ArrowUp"), press(9, "ArrowDown"), press(8, "ArrowDown")]).toEqual([
          0, 9, 8,
        ]);
      },
    },
    {
      id: "createRovingIndex.grid.home-and-end",
      says: "with columns Home and End go to the ends of the row that are not disabled, and with Ctrl to those of the grid",
      status: "holds",
      env: "browser",
      check: (env) => {
        const ctrlKey = true;
        const { press } = filled(env, 8, { columns: 3, isItemDisabled: oneOf(0, 3, 7) });
        expect([press(5, "Home"), press(4, "End"), press(6, "End")]).toEqual([4, 5, 6]);
        expect([press(5, "Home", { ctrlKey }), press(1, "End", { ctrlKey })]).toEqual([1, 6]);
      },
    },
    {
      id: "createRovingIndex.handlers.run-first",
      says: "runs the item's own onClick and onKeyDown before its own work, and moves nothing for a key whose default they prevent",
      status: "holds",
      env: "browser",
      check: (env) => {
        const seen: string[] = [];
        const { press, buttons, calls } = filled(
          env,
          3,
          { onFocusChange: (index) => seen.push(`index ${index}`) },
          {
            onClick: () => seen.push("click"),
            onKeyDown: (event) => {
              seen.push(event.key);
              if (event.key === "End") event.preventDefault();
            },
          },
        );
        expect([press(0, "ArrowRight"), press(1, "End")]).toEqual([1, 1]);
        buttons[2].click();
        env.flush();
        expect([seen, calls]).toEqual([["ArrowRight", "index 1", "End", "click", "index 2"], []]);
      },
    },
    {
      id: "createRovingIndex.keys.activate-on-focus",
      says: "with activateOnFocus a key that moves focus to an item clicks it once and calls onFocusChange once",
      status: "holds",
      env: "browser",
      check: (env) => {
        const clicks: EventTarget[] = [];
        const { press, buttons, calls } = filled(
          env,
          3,
          { activateOnFocus: true },
          {
            onClick: ({ currentTarget }) => {
              if (currentTarget) clicks.push(currentTarget);
            },
          },
        );
        expect(press(0, "ArrowRight")).toBe(1);
        expect(clicks).toEqual([buttons[1]]);
        expect(calls).toEqual([1]);
      },
    },
    {
      id: "createRovingIndex.items.removed-element",
      says: "a key moves the tab stop to an item whose element left the page, clicks nothing there and leaves focus",
      status: "holds",
      env: "browser",
      check: (env) => {
        const clicks: Event[] = [];
        const { press, buttons, tabStops } = filled(
          env,
          2,
          { activateOnFocus: true },
          { onClick: (event) => clicks.push(event) },
        );
        buttons[1].remove();
        expect([press(0, "ArrowRight"), tabStops(), clicks]).toEqual([0, [1], []]);
      },
    },
    {
      id: "createRovingIndex.server.initial-value",
      says: "renders the tab stop on the server without a browser global",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (see) => {
          const { focusedIndex, getItemProps } = env.library.createRovingIndex({
            total: 2,
            isItemDisabled: (index) => index === 0,
          });
          see(focusedIndex(), getItemProps({ index: 0 }).tabindex);
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual([1, -1]);
      },
    },
  ],
};
