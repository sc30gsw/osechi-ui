import { render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

const { createRovingItems } = await import("#/dist/authoring.js");

const settled = () => new Promise((resolve) => setTimeout(resolve));

function listOf(...first: readonly string[]) {
  const [keys, setKeys] = createSignal(first);
  const table = document.body.appendChild(document.createElement("table"));
  const host = table.createTBody();
  const dispose = render(() => {
    const item = createRovingItems(keys);
    return (
      <For each={keys()}>
        {(key) => (
          <tr {...item(() => key)}>
            <td>{key}</td>
          </tr>
        )}
      </For>
    );
  }, host);
  flush();
  onTestFinished(() => {
    dispose();
    table.remove();
  });
  const items = () => [...host.rows];
  return {
    focus: (key: string) =>
      items()
        .find(({ textContent }) => textContent === key)
        ?.focus(),
    tabStops: async () => {
      await settled();
      flush();
      return items().flatMap((item) => (item.tabIndex === 0 ? [item.textContent] : []));
    },
    show: (...next: readonly string[]) => {
      setKeys(next);
      flush();
    },
  };
}

test("the arrow keys, Home and End move the focus over the items, and the item that has it is the tab stop", async () => {
  const list = listOf("a", "b", "c");
  expect(await list.tabStops()).toEqual(["a"]);
  list.focus("a");
  const reached: unknown[] = [];
  for (const key of ["ArrowDown", "End", "ArrowUp", "Home", "ArrowUp"]) {
    await userEvent.keyboard(`{${key}}`);
    reached.push([document.activeElement?.textContent, ...(await list.tabStops())]);
  }
  expect(reached).toEqual([
    ["b", "b"],
    ["c", "c"],
    ["b", "b"],
    ["a", "a"],
    ["a", "a"],
  ]);
});

test("the first item is the tab stop after a new order, until one had the focus", async () => {
  const list = listOf("a", "b", "c");
  await list.tabStops();
  list.show("c", "b", "a");
  expect(await list.tabStops()).toEqual(["c"]);
  list.focus("b");
  list.show("a", "b", "c");
  expect(await list.tabStops()).toEqual(["b"]);
});
