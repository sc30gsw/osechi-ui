import { For, Loading, render, Show } from "@solidjs/web";
import * as fc from "fast-check";
import { createSignal, onCleanup } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import {
  createRovingIndex,
  type RovingIndexOptions,
  type RovingIndexReturn,
  type RovingItemInput,
} from "#/src/index.ts";
import { heldUpdates } from "#/spec/loading.ts";
import { expectNoAxeViolations } from "#/tests/support/accessibility.ts";
import { flush, mount, record, unmount } from "#/tests/support/browser-harness.ts";
import { attached, button, focusedId, tab } from "#/tests/support/dom.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Shown = {
  names: () => readonly string[];
  disabled?: () => readonly string[];
  on?: (name: string) => Omit<RovingItemInput, "index">;
};

function toolbar(
  shown: Shown,
  options: Omit<RovingIndexOptions, "total" | "isItemDisabled"> = {},
): RovingIndexReturn & { host: HTMLElement; calls: number[]; tabStops: () => string[] } {
  const calls: number[] = [];
  const host = attached(document.createElement("div"));
  const [spreads, setSpreads] = createSignal(true, { ownedWrite: true });
  const isDisabled = (name: string | undefined) =>
    name !== undefined && (shown.disabled?.().includes(name) ?? false);
  const roving = mount(() => {
    const created = createRovingIndex({
      onFocusChange: (index) => calls.push(index),
      ...options,
      total: () => shown.names().length,
      isItemDisabled: (index) => isDisabled(shown.names()[index]),
    });
    onCleanup(() => setSpreads(false));
    return created;
  });
  onTestFinished(
    render(
      () => (
        <div role="toolbar" aria-label="Text">
          <For each={shown.names()}>
            {(name, index) => (
              <button
                type="button"
                id={name}
                style={{ padding: "8px 16px" }}
                aria-disabled={isDisabled(name) ? "true" : undefined}
                {...(spreads() ? roving.getItemProps({ index: index(), ...shown.on?.(name) }) : {})}
              >
                {name}
              </button>
            )}
          </For>
        </div>
      ),
      host,
    ),
  );
  flush();
  const tabStops = () => [...host.querySelectorAll('[tabindex="0"]')].map(({ id }) => id);
  return { ...roving, host, calls, tabStops };
}

function letters(count: number): string[] {
  return "abcdefgh".slice(0, count).split("");
}

function item(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`no item ${id} is on the page.`);
  return found;
}

async function pressed(from: string, keys: string): Promise<string> {
  item(from).focus();
  await userEvent.keyboard(keys);
  flush();
  return focusedId();
}

function heard(id: string, key: string): string {
  item(id).focus();
  item(id).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  flush();
  return focusedId();
}

test("Tab reaches the group once, the arrow keys, Home and End move focus and the tab stop, and Tab leaves it", async () => {
  button("before").focus();
  const { host, calls, tabStops, focusedIndex } = toolbar({ names: () => letters(3) });
  button("after");
  await expectNoAxeViolations(host);

  await tab();
  const visited = [focusedId()];
  for (const key of ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowLeft", "Home", "End"]) {
    await userEvent.keyboard(`{${key}}`);
    flush();
    visited.push(focusedId());
  }
  expect(visited).toEqual(["a", "b", "c", "a", "c", "a", "c"]);
  expect([tabStops(), focusedIndex()]).toEqual([["c"], 2]);
  expect(calls).toEqual([1, 2, 0, 2, 0, 2]);
  await expectNoAxeViolations(host);
  await tab();
  expect(focusedId()).toBe("after");
  await tab(true);
  expect(focusedId()).toBe("c");
});

test("a key that moves focus holds back the page's scroll, and one with nowhere to go leaves it", () => {
  toolbar({ names: () => letters(2) }, { loop: false });
  const defaultOf = (id: string) => {
    const event = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    item(id).dispatchEvent(event);
    return event.defaultPrevented ? "held back" : "left";
  };
  expect([defaultOf("a"), defaultOf("b")]).toEqual(["held back", "left"]);
});

test("a key to an item that is not on the page moves the tab stop to it and leaves focus", () => {
  const roving = mount(() => createRovingIndex({ total: 3 }));
  const only = button("only");
  const props = roving.getItemProps({ index: 0 });
  props.ref(only);
  only.addEventListener("keydown", props.onKeyDown);
  expect(heard("only", "ArrowRight")).toBe("only");
  expect(roving.focusedIndex()).toBe(1);
});

test("the first tab stop is initialIndex, read once, or the first item that is not disabled", () => {
  const [initial, setInitial] = createSignal(2);
  const given = toolbar({ names: () => letters(3) }, { initialIndex: initial });
  setInitial(1);
  flush();
  expect(given.focusedIndex()).toBe(2);

  const { focusedIndex, calls } = toolbar({ names: () => letters(3), disabled: () => ["a"] });
  expect(focusedIndex()).toBe(1);
  expect(calls).toEqual([]);
});

test("the item's own handlers run first, and a key whose default they prevent moves nothing", async () => {
  const seen: string[] = [];
  const { focusedIndex } = toolbar({
    names: () => letters(3),
    on: (name) => ({
      onClick: () => seen.push(`click ${name}`),
      onKeyDown: (event) => {
        seen.push(`${event.key} on ${name}`);
        if (name === "b") event.preventDefault();
      },
    }),
  });

  expect(await pressed("a", "{ArrowRight}{ArrowRight}")).toBe("b");
  await userEvent.click(item("c"));
  flush();
  expect(focusedIndex()).toBe(2);
  expect(seen).toEqual(["ArrowRight on a", "ArrowRight on b", "click c"]);
});

test("the options are live: orientation, dir and loop change which key moves where", async () => {
  const [orientation, setOrientation] = createSignal<"horizontal" | "vertical" | "both">(
    "vertical",
  );
  const [dir, setDir] = createSignal<"ltr" | "rtl">("ltr");
  const [loop, setLoop] = createSignal(true);
  toolbar({ names: () => letters(3) }, { orientation, dir, loop });

  expect(await pressed("b", "{ArrowRight}")).toBe("b");
  expect(await pressed("b", "{ArrowDown}")).toBe("c");
  setOrientation("both");
  setDir("rtl");
  flush();
  expect(await pressed("b", "{ArrowRight}")).toBe("a");
  expect(await pressed("a", "{ArrowRight}")).toBe("c");
  expect(await pressed("b", "{ArrowUp}")).toBe("a");
  setLoop(false);
  flush();
  expect(await pressed("a", "{ArrowRight}")).toBe("a");
});

test("items that are removed, added and moved are found at their new place", () => {
  const [names, setNames] = createSignal(letters(4));
  const { tabStops } = toolbar({ names });

  setNames(["b", "c", "d"]);
  flush();
  expect(tabStops()).toEqual(["b"]);
  expect(heard("b", "ArrowRight")).toBe("c");
  setNames(["d", "c", "b"]);
  flush();
  expect(heard("c", "ArrowRight")).toBe("b");
  expect(heard("b", "ArrowRight")).toBe("d");
  setNames(["d", "c", "b", "e"]);
  flush();
  expect(heard("d", "ArrowLeft")).toBe("e");
  expect(tabStops()).toEqual(["e"]);
});

for (const { rows, idAfter } of [
  { rows: "the same rows and a new one first", idAfter: (id: string) => id },
  { rows: "rows that are all made again", idAfter: (id: string) => `${id}2` },
]) {
  test(`while an update to ${rows} loads, the keys move focus among the items the page still shows, and after it among the new ones`, async () => {
    const [ids, setIds] = createSignal(letters(3));
    const { waiting, load } = heldUpdates({ flush });
    const host = attached(document.createElement("div"));
    const Rows = () => {
      const { getItemProps } = createRovingIndex({ total: () => ids().length });
      const loaded = waiting(ids);
      return (
        <div>
          <p>{loaded().length}</p>
          <For each={ids()}>
            {(id, index) => (
              <button type="button" id={id} {...getItemProps({ index: index() })}>
                {id}
              </button>
            )}
          </For>
        </div>
      );
    };
    onTestFinished(
      render(
        () => (
          <Loading fallback="loading">
            <Rows />
          </Loading>
        ),
        host,
      ),
    );
    flush();

    setIds(["new", ...letters(3).map(idAfter)]);
    flush();
    expect(host.textContent).toBe("3abc");
    expect([heard("b", "ArrowRight"), heard("c", "Home"), heard("a", "End")]).toEqual([
      "c",
      "a",
      "c",
    ]);
    await load();
    expect([heard(idAfter("a"), "ArrowLeft"), heard("new", "End")]).toEqual(["new", idAfter("c")]);
  });
}

test("an item's own onKeyDown that takes the group away ends the key there", () => {
  const [group, setGroup] = createSignal<{ items: number } | undefined>({ items: 2 });
  const host = attached(document.createElement("div"));
  const Item = (props: { items: number }) => {
    const { getItemProps } = createRovingIndex({ total: () => props.items });
    const close = () => {
      setGroup(undefined);
      flush();
    };
    return <button type="button" id="only" {...getItemProps({ index: 0, onKeyDown: close })} />;
  };
  onTestFinished(
    render(() => <Show when={group()}>{(shown) => <Item items={shown().items} />}</Show>, host),
  );
  flush();
  const errors = record(window, "error");
  const only = item("only");

  only.dispatchEvent(
    new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
  );
  expect([host.childElementCount, errors]).toEqual([0, []]);
});

test("when the tab stop's item goes or is disabled, the tab stop moves to one that is not, is told once, and stays when the items come back", () => {
  const [names, setNames] = createSignal(letters(5));
  const [disabled, setDisabled] = createSignal<string[]>(["c"]);
  const { tabStops, calls, setFocusedIndex } = toolbar({ names, disabled });
  setFocusedIndex(4);
  flush();

  setNames(letters(3));
  flush();
  expect([tabStops(), calls]).toEqual([["b"], [4, 1]]);
  setNames(letters(5));
  flush();
  expect([tabStops(), calls]).toEqual([["b"], [4, 1]]);
  setDisabled(["b"]);
  flush();
  expect([tabStops(), calls]).toEqual([["a"], [4, 1, 0]]);
  setNames([]);
  flush();
  setNames(letters(2));
  flush();
  expect([tabStops(), calls]).toEqual([["a"], [4, 1, 0]]);
});

test("controlled, a request leaves the index to the consumer, focus moves, and a consumer that follows moves the tab stop", async () => {
  const [index, setIndex] = createSignal<number | undefined>(0);
  const calls: number[] = [];
  const follows = { on: false };
  const { focusedIndex, tabStops } = toolbar(
    { names: () => letters(3) },
    {
      focusedIndex: index,
      onFocusChange: (next) => {
        calls.push(next);
        if (follows.on) setIndex(next);
      },
    },
  );

  expect(await pressed("a", "{ArrowRight}")).toBe("b");
  expect([focusedIndex(), calls]).toEqual([0, [1]]);
  follows.on = true;
  await userEvent.click(item("c"));
  flush();
  expect([tabStops(), calls]).toEqual([["c"], [1, 2]]);
  setIndex(undefined);
  flush();
  expect(focusedIndex()).toBe(0);
});

test("controlled at an item that goes, the group keeps a tab stop, and the consumer is told the new index and can take it", () => {
  const [names, setNames] = createSignal(letters(3));
  const [index, setIndex] = createSignal<number | undefined>(2);
  const calls: number[] = [];
  const { tabStops } = toolbar(
    { names },
    {
      focusedIndex: index,
      onFocusChange: (next) => {
        calls.push(next);
        setIndex(next);
      },
    },
  );

  setNames(letters(2));
  flush();
  expect([tabStops(), index(), calls]).toEqual([["b"], 1, [1]]);
});

test("controlled at a disabled item by a consumer that does not follow, a request calls onFocusChange once, and the new index once more only when the consumer sets another one that does not serve", () => {
  const [index, setIndex] = createSignal<number | undefined>(1);
  const calls: number[] = [];
  const { setFocusedIndex, tabStops } = toolbar(
    { names: () => letters(3), disabled: () => ["b"] },
    { focusedIndex: index, onFocusChange: (next) => calls.push(next) },
  );

  expect([tabStops(), calls]).toEqual([["a"], [0]]);
  setFocusedIndex(2);
  flush();
  expect([tabStops(), calls]).toEqual([["a"], [0, 2]]);
  setIndex(7);
  flush();
  expect([tabStops(), calls]).toEqual([["c"], [0, 2, 2]]);
});

type Values = { outside: number | undefined; inside: number };
type Model = Tick<Values> & { requestThisTick: number | undefined; calls: number[] };
type Real = {
  roving: RovingIndexReturn;
  setOutside: (next: number | undefined) => void;
  calls: number[];
};

const place = fc.nat(3);
const callsAgree = (model: Model, real: Real) =>
  expect(real.calls, "the onFocusChange calls").toEqual(model.calls);
const request = (label: string, make: (real: Real, index: number) => void) =>
  place.map((index) =>
    command<Model, Real>(`${label} ${index}`, (model, real) => {
      make(real, index);
      if (model.committed.outside === undefined) {
        if (model.staged.inside !== index) {
          model.staged = { ...model.staged, inside: index };
          model.calls.push(index);
        }
      } else if (model.requestThisTick !== index) {
        model.requestThisTick = index;
        model.calls.push(index);
      }
      callsAgree(model, real);
    }),
  );

const commands = [
  request("setFocusedIndex", ({ roving }, index) => roving.setFocusedIndex(index)),
  request("a click on", ({ roving }, index) =>
    roving.getItemProps({ index }).onClick(new MouseEvent("click")),
  ),
  fc.option(place, { nil: undefined }).map((next) =>
    command<Model, Real>(`the consumer sets focusedIndex to ${String(next)}`, (model, real) => {
      real.setOutside(next);
      model.staged = { ...model.staged, outside: next };
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, real) => {
      model.requestThisTick = undefined;
      expect(real.roving.focusedIndex(), "the index after the flush").toBe(
        model.committed.outside ?? model.committed.inside,
      );
      callsAgree(model, real);
    }),
  ),
];

test("for every generated sequence of requests, clicks, consumer writes and flushes, it agrees with a model of the two indices", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.record({ outside: fc.option(place, { nil: undefined }), inside: place }),
      fc.commands(commands, { maxCommands: 30, size: "medium" }),
      (start, sequence) => {
        const calls: number[] = [];
        const [outside, setOutside] = createSignal(start.outside);
        const roving = mount(() =>
          createRovingIndex({
            total: 4,
            focusedIndex: outside,
            initialIndex: start.inside,
            onFocusChange: (index) => calls.push(index),
          }),
        );
        const model: Model = {
          staged: start,
          committed: start,
          requestThisTick: undefined,
          calls: [],
        };
        fc.modelRun(() => ({ model, real: { roving, setOutside, calls } }), sequence);
        unmount();
      },
    ),
  );
});
