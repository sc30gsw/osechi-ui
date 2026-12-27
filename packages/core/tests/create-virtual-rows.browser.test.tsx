import { render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { createVirtualRows, Table } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
beforeAll(async () => {
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});
afterAll(() => stylesheet.remove());

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const count = 3000;
const numbers = Array.from({ length: count }, (_, index) => String(index));
const tall = (key: string) => (Number(key) % 7 === 0 ? 90 : 45);
const clear = "rgba(0, 0, 0, 0)";

function mountedTable() {
  const [keys, setKeys] = createSignal<readonly string[]>(numbers);
  const [native, setNative] = createSignal(false);
  const made: string[] = [];
  let virtual!: Library.VirtualRows;
  function Long() {
    const rows = createVirtualRows({ keys, estimateHeight: 45, headerHeight: 36 });
    virtual = rows;
    return (
      <Table.ScrollContainer
        minWidth={200}
        maxHeight={400}
        type={native() ? "native" : "scrollarea"}
        ref={(element) => {
          if (native()) rows.scrollerRef(element);
        }}
        scrollAreaProps={{ viewportRef: rows.scrollerRef }}
      >
        <Table striped stickyHeader layout="fixed">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Number</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            <For each={rows.entries()}>
              {(entry) => {
                if (entry.kind === "space") {
                  return (
                    <tr aria-hidden="true">
                      <td style={{ height: `${entry.height}px`, padding: 0 }} />
                    </tr>
                  );
                }
                made.push(entry.key);
                return (
                  <Table.Tr ref={entry.ref} data-key={entry.key} aria-rowindex={entry.index + 2}>
                    <Table.Td h={tall(entry.key)}>
                      <button type="button">{entry.key}</button>
                    </Table.Td>
                  </Table.Tr>
                );
              }}
            </For>
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    );
  }
  const host = document.createElement("div");
  host.style.width = "400px";
  document.body.append(host);
  const dispose = render(() => <Long />, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  const view = () =>
    host.querySelector<HTMLElement>("[data-scrollarea-viewport]") ??
    (host.firstElementChild as HTMLElement);
  const drawn = () => [...host.querySelectorAll<HTMLElement>("tr[data-key]")];
  const inView = () => {
    const top = host.querySelector("thead")?.getBoundingClientRect().bottom ?? 0;
    const { bottom } = view().getBoundingClientRect();
    return drawn().filter((row) => {
      const box = row.getBoundingClientRect();
      return box.bottom > top + 1 && box.top < bottom - 1;
    });
  };
  const problems = () => {
    const top = host.querySelector("thead")?.getBoundingClientRect().bottom ?? 0;
    const { bottom } = view().getBoundingClientRect();
    const seen = inView();
    const first = seen[0]?.getBoundingClientRect();
    const last = seen.at(-1)?.getBoundingClientRect();
    return [
      ...((first?.top ?? Infinity) > top + 1 ? ["a gap at the top"] : []),
      ...((last?.bottom ?? 0) < bottom - 6 ? ["a gap at the end"] : []),
      ...(drawn().length > 40 ? [`${drawn().length} rows drawn`] : []),
      ...drawn().flatMap((row) => {
        const index = Number(row.ariaRowIndex) - 2;
        const filled = getComputedStyle(row).backgroundColor !== clear;
        return [
          ...(filled === (index % 2 === 0) ? [] : [`the stripe of row ${index}`]),
          ...(keys()[index] === row.dataset["key"] ? [] : [`the index of row ${index}`]),
        ];
      }),
    ];
  };
  const settled = () => expect.poll(problems).toEqual([]);
  return { host, view, drawn, inView, settled, setKeys, setNative, made, virtual: () => virtual };
}

const keyOf = (row: HTMLElement | undefined) => row?.dataset["key"];

test("only the rows in view are drawn, with no gap and each with its own stripe and index, wherever the table is scrolled, for rows of two heights", async () => {
  const { view, inView, settled } = mountedTable();
  await settled();
  expect(keyOf(inView()[0])).toBe("0");
  for (const top of [50, 140, 4000, 4045, 90_000, 20_000]) {
    view().scrollTop = top;
    await settled();
  }
  await expect
    .poll(() => {
      view().scrollTop = view().scrollHeight;
      return keyOf(inView().at(-1));
    })
    .toBe(String(count - 1));
  await settled();
});

test("a row that stays in view keeps its element while the table scrolls", async () => {
  const { view, inView, settled, made } = mountedTable();
  await settled();
  view().scrollTop = 2000;
  await settled();
  const middle = inView()[3] as HTMLElement;
  made.splice(0);
  view().scrollTop += 45;
  await settled();
  expect(inView()).toContain(middle);
  expect(made.length).toBeLessThan(4);
});

test("showRow puts a row right under the sticky header, and does nothing for a key the table has not", async () => {
  const { host, view, inView, settled, virtual } = mountedTable();
  await settled();
  virtual().showRow("2001", "start");
  await expect.poll(() => keyOf(inView()[0])).toBe("2001");
  await settled();
  const top = host.querySelector("thead")?.getBoundingClientRect().bottom ?? 0;
  expect(Math.abs((inView()[0]?.getBoundingClientRect().top ?? 0) - top)).toBeLessThan(2);
  const before = view().scrollTop;
  virtual().showRow("no such row");
  expect(view().scrollTop).toBe(before);
});

test("a sort moves the drawn rows with their heights, stripes and indexes, and a filter takes the rows away", async () => {
  const { drawn, inView, settled, setKeys, view } = mountedTable();
  await settled();
  const zero = drawn()[0];
  const [first, second, ...rest] = numbers;
  setKeys([second ?? "", first ?? "", ...rest]);
  flush();
  await settled();
  expect(inView().slice(0, 2).map(keyOf)).toEqual(["1", "0"]);
  expect(drawn()[1]).toBe(zero);
  view().scrollTop = 135;
  await settled();
  setKeys(numbers.toReversed());
  flush();
  await settled();
  setKeys(numbers.slice(0, 3));
  flush();
  await expect.poll(() => drawn().map(keyOf)).toEqual(["0", "1", "2"]);
  setKeys([]);
  flush();
  expect(drawn()).toEqual([]);
});

test("another element that scrolls takes the place of the first", async () => {
  const { host, inView, settled, setNative, view } = mountedTable();
  await settled();
  setNative(true);
  flush();
  expect(host.querySelector("[data-scrollarea-viewport]")).toBe(null);
  view().scrollTop = 50_000;
  await settled();
  expect(Number(keyOf(inView()[0]))).toBeGreaterThan(500);
});
