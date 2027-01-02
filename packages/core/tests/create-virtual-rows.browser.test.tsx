import { render } from "@solidjs/web";
import {
  type Accessor,
  createMemo,
  createRoot,
  createSignal,
  flush,
  For,
  latest,
  Loading,
  merge,
} from "solid-js";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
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

const fromTheEnd = ({ scrollHeight, scrollTop, clientHeight }: HTMLElement) =>
  Math.round(scrollHeight - scrollTop - clientHeight);

test("one scroll to the end shows the last row whole, where the rows never drawn are taller than the estimate", async () => {
  const { view, inView, settled } = mountedTable();
  await settled();
  view().scrollTop = view().scrollHeight;
  await settled();
  await expect.poll(() => fromTheEnd(view())).toBe(0);
  expect(keyOf(inView().at(-1))).toBe(String(count - 1));
});

test.for(["auto", "start", "center", "end"] as const)(
  "showRow of the last row shows it whole with align %s, where the rows are taller than the estimate",
  async (align) => {
    const { scroller, drawn, virtual } = plainList(
      () => numbers,
      () => 90,
    );
    await nextFrames();
    virtual.showRow(String(count - 1), align);
    await expect.poll(() => drawn().map(keyOf)).toContain(String(count - 1));
    await nextFrames();
    expect(fromTheEnd(scroller)).toBe(0);
  },
);

test.for([
  ["start", 0],
  ["center", 155],
  ["end", 310],
] as const)(
  "showRow puts a row in the middle of the list at its place with align %s, where the rows are taller than the estimate",
  async ([align, place]) => {
    const { scroller, drawn, virtual } = plainList(
      () => numbers,
      () => 90,
    );
    await nextFrames();
    virtual.showRow("1500", align);
    const top = () =>
      Math.round(
        (drawn()
          .find((row) => keyOf(row) === "1500")
          ?.getBoundingClientRect().top ?? NaN) - scroller.getBoundingClientRect().top,
      );
    await expect.poll(top).toBe(place);
    await nextFrames();
    expect(top()).toBe(place);
  },
);

test("the end is let go at a scroll up, and when rows are added or a row grows", async () => {
  const [keys, setKeys] = createSignal<readonly string[]>(numbers);
  const { scroller, drawn } = plainList(keys, () => 90);
  await nextFrames();
  scroller.scrollTop = scroller.scrollHeight;
  await nextFrames();
  await nextFrames();
  expect(fromTheEnd(scroller)).toBe(0);
  const end = scroller.scrollTop;
  setKeys([...numbers, "a", "b", "c", "d", "e", "f"]);
  await nextFrames();
  await nextFrames();
  expect(scroller.scrollTop).toBe(end);
  scroller.scrollTop = scroller.scrollHeight;
  await nextFrames();
  await nextFrames();
  expect(fromTheEnd(scroller)).toBe(0);
  const before = scroller.scrollTop;
  (drawn().at(-1) as HTMLElement).style.height = "200px";
  await nextFrames();
  await nextFrames();
  expect(scroller.scrollTop).toBe(before);
  scroller.scrollTop -= 1000;
  await nextFrames();
  await nextFrames();
  expect(fromTheEnd(scroller)).toBeGreaterThan(900);
});

test.for(["the End key", "the End key pressed twice", "a smooth scroll"])(
  "%s reaches the end, where the rows are taller than the estimate",
  async (way) => {
    const { scroller, drawn } = plainList(
      () => numbers.slice(0, 300),
      () => 90,
    );
    await nextFrames();
    if (way === "a smooth scroll") {
      scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
    } else {
      scroller.tabIndex = 0;
      scroller.focus();
      await userEvent.keyboard("{End}");
    }
    if (way === "the End key pressed twice") {
      await expect.poll(() => scroller.scrollTop, { interval: 10 }).toBeGreaterThan(500);
      await userEvent.keyboard("{End}");
    }
    await expect.poll(() => drawn().map(keyOf), { timeout: 5000 }).toContain("299");
    await expect.poll(() => fromTheEnd(scroller)).toBe(0);
  },
);

test("content after the rows that loads more at the end loads once for one scroll", async () => {
  const { scroller } = plainList(
    () => numbers,
    () => 45,
  );
  await nextFrames();
  const loads: number[] = [];
  scroller.addEventListener("scroll", () => {
    if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 300) return;
    loads.push(scroller.scrollTop);
    const more = document.createElement("div");
    more.style.height = "1000px";
    scroller.append(more);
  });
  scroller.scrollTop = scroller.scrollHeight;
  for (let frame = 0; frame < 10; frame += 1) await nextFrames();
  expect(loads.length).toBe(1);
});

test("a row that is folded after showRow does not move the view, though it makes room for new rows", async () => {
  const { scroller, drawn, virtual } = plainList(
    () => numbers,
    () => 150,
  );
  await nextFrames();
  virtual.showRow("1500", "end");
  await nextFrames();
  await nextFrames();
  const before = scroller.scrollTop;
  const rowBefore = drawn().find((row) => keyOf(row) === "1499") as HTMLElement;
  rowBefore.style.height = "45px";
  await nextFrames();
  await nextFrames();
  expect(scroller.scrollTop).toBe(before);
});

test("a scroll that the app makes right after showRow stays", async () => {
  const { scroller, drawn, virtual } = plainList(
    () => numbers,
    () => 90,
  );
  await nextFrames();
  virtual.showRow("1500", "start");
  await nextFrames();
  await nextFrames();
  virtual.showRow("2000", "start");
  scroller.scrollTop = 0;
  await nextFrames();
  await nextFrames();
  expect(scroller.scrollTop).toBeLessThan(1000);
  expect(drawn().map(keyOf)).toContain("5");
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

test("showRow shows a row whole at the end of a view whose sticky header stands above the rows", async () => {
  const { host, view, settled, virtual } = mountedTable();
  await settled();
  virtual().showRow("2001", "end");
  const distance = () => {
    const row = host.querySelector('[data-key="2001"]')?.getBoundingClientRect().bottom;
    return Math.abs((row ?? Number.NaN) - view().getBoundingClientRect().bottom);
  };
  await expect.poll(distance).toBeLessThanOrEqual(1);
  await nextFrames();
  expect(distance()).toBeLessThanOrEqual(1);
});

test("a sort right after showRow does not make the view jump away, though the new rows are taller than the estimate", async () => {
  const [keys, setKeys] = createSignal<readonly string[]>(numbers);
  const { scroller, virtual } = plainList(keys, () => 90);
  await nextFrames();
  virtual.showRow("2000", "start");
  const { scrollTop } = scroller;
  expect(scrollTop).toBeGreaterThan(1000);
  setKeys(numbers.toReversed());
  flush();
  await nextFrames();
  expect(Math.abs(scroller.scrollTop - scrollTop)).toBeLessThan(1000);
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

function plainList(
  keys: Accessor<readonly string[]>,
  heightOf: (key: string) => number,
  options: Partial<Library.VirtualRowsOptions> = {},
  textOf: (key: string) => string | undefined = () => undefined,
) {
  let virtual!: Library.VirtualRows;
  function List() {
    const rows = createVirtualRows(merge({ keys, estimateHeight: 45 }, options));
    virtual = rows;
    return (
      <div ref={rows.scrollerRef} style={{ height: "400px", overflow: "auto" }}>
        <Loading fallback={<p>Loading</p>}>
          <For each={rows.entries()}>
            {(entry) =>
              entry.kind === "space" ? (
                <div style={{ height: `${entry.height}px` }} />
              ) : (
                <div
                  ref={entry.ref}
                  data-key={entry.key}
                  style={{ height: `${heightOf(entry.key)}px` }}
                >
                  {textOf(entry.key)}
                </div>
              )
            }
          </For>
        </Loading>
      </div>
    );
  }
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => <List />, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  const scroller = host.firstElementChild as HTMLElement;
  const drawn = () => [...host.querySelectorAll<HTMLElement>("[data-key]")];
  return { host, scroller, drawn, virtual };
}

const textsOf = (rows: readonly HTMLElement[]) => rows.map(({ textContent }) => textContent);

const nextFrames = () =>
  new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done))));

test("the keys are read once for each change of them, however many rows there are and however often the view scrolls", async () => {
  const reads: number[] = [];
  const { scroller, drawn } = plainList(
    () => {
      reads.push(1);
      return numbers.map((key) => key);
    },
    () => 45,
  );
  await nextFrames();
  for (const top of [500, 5000, 50_000]) {
    scroller.scrollTop = top;
    await expect.poll(() => drawn().map(keyOf)).toContain(String(Math.floor(top / 45)));
  }
  expect(reads.length).toBe(1);
});

test("a scroll up moves the rows by as much as the scroll, where rows above are taller than the estimate", async () => {
  const { scroller, drawn } = plainList(
    () => numbers,
    (key) => (Number(key) % 3 === 0 ? 120 : 45),
  );
  await nextFrames();
  scroller.scrollTop = 60_000;
  await nextFrames();
  await nextFrames();
  const jumps: number[] = [];
  for (let step = 0; step < 25; step += 1) {
    const row = drawn().find((one) => one.getBoundingClientRect().top >= 100) as HTMLElement;
    const before = row.getBoundingClientRect().top;
    scroller.scrollTop -= 60;
    await nextFrames();
    jumps.push(Math.round(row.getBoundingClientRect().top - before));
  }
  expect(jumps).toEqual(jumps.map(() => 60));
});

test("rows whose keys come later show the fallback of Loading, and then scroll", async () => {
  let come!: (keys: readonly string[]) => void;
  const later = new Promise<readonly string[]>((resolve) => {
    come = resolve;
  });
  const keys = createRoot((dispose) => {
    cleanups.push(dispose);
    return createMemo(() => later);
  });
  const { host, scroller, drawn, virtual } = plainList(keys, () => 45);
  await nextFrames();
  virtual.showRow("5");
  expect(host.textContent).toBe("Loading");
  come(numbers);
  await expect.poll(() => drawn().map(keyOf)).toContain("5");
  scroller.scrollTop = 45_000;
  await expect.poll(() => drawn().map(keyOf)).toContain("1005");
});

test("rows whose keys are fetched again stay in view while the list scrolls, until the new keys come", async () => {
  const [backwards, setBackwards] = createSignal(false);
  let come!: (keys: readonly string[]) => void;
  const keys = createRoot((dispose) => {
    cleanups.push(dispose);
    return createMemo((): readonly string[] | Promise<readonly string[]> =>
      backwards()
        ? new Promise((resolve) => {
            come = resolve;
          })
        : numbers,
    );
  });
  const texts = createRoot((dispose) => {
    cleanups.push(dispose);
    return createMemo(() => new Map(keys().map((key) => [key, `Row ${key}`])));
  });
  const { scroller, drawn, virtual } = plainList(
    keys,
    () => 45,
    {},
    (key) => latest(texts).get(key),
  );
  await nextFrames();
  setBackwards(true);
  await nextFrames();
  for (const row of [20, 100, 500]) {
    scroller.scrollTop = row * 45;
    await expect.poll(() => drawn().map(keyOf)).toContain(String(row + 1));
  }
  virtual.showRow("1000", "start");
  await expect.poll(() => drawn().map(keyOf)).toContain("1001");
  come(numbers.toReversed());
  await expect.poll(() => drawn().map(keyOf)).toContain(String(count - 1 - 1001));
  expect(textsOf(drawn())).toEqual(drawn().map((row) => `Row ${keyOf(row)}`));
});

test("a row found by its key shows its own text while a new order waits for another fetch", async () => {
  const [backwards, setBackwards] = createSignal(false);
  let come!: (text: string) => void;
  const { keys, texts, panel } = createRoot((dispose) => {
    cleanups.push(dispose);
    const sorted = createMemo(() => (backwards() ? numbers.toReversed() : numbers));
    return {
      keys: sorted,
      texts: createMemo(() => new Map(sorted().map((key) => [key, `Row ${key}`]))),
      panel: createMemo((): string | Promise<string> =>
        backwards()
          ? new Promise((resolve) => {
              come = resolve;
            })
          : "Forwards",
      ),
    };
  });
  const beside = document.createElement("p");
  document.body.append(beside);
  const disposePanel = render(() => <Loading fallback="Loading">{panel()}</Loading>, beside);
  cleanups.push(() => {
    disposePanel();
    beside.remove();
  });
  const { drawn } = plainList(
    keys,
    () => 45,
    {},
    (key) => latest(texts).get(key),
  );
  await nextFrames();
  setBackwards(true);
  await nextFrames();
  expect(textsOf(drawn())).toEqual(drawn().map((row) => `Row ${keyOf(row)}`));
  come("Backwards");
  await expect.poll(() => drawn().map(keyOf)).toContain(String(count - 1));
  expect(textsOf(drawn())).toEqual(drawn().map((row) => `Row ${keyOf(row)}`));
});

test("as many other rows below the view give the list their own height at once", async () => {
  const [keys, setKeys] = createSignal<readonly string[]>(numbers);
  const { scroller, drawn } = plainList(keys, () => 90);
  await nextFrames();
  const unseen = scroller.scrollHeight;
  scroller.scrollTop = 30_000;
  await expect.poll(() => drawn().map(keyOf)).not.toContain("0");
  await nextFrames();
  scroller.scrollTop = 0;
  await expect.poll(() => drawn().map(keyOf)).toContain("0");
  expect(scroller.scrollHeight).toBeGreaterThan(unseen);
  setKeys(numbers.map((key, index) => (index > 100 ? `other ${key}` : key)));
  await nextFrames();
  expect(scroller.scrollHeight).toBe(unseen);
});

test("a new estimate and a new overscan count at once", async () => {
  const [estimate, setEstimate] = createSignal(45);
  const [overscan, setOverscan] = createSignal(0);
  const { scroller, drawn } = plainList(
    () => numbers,
    () => 45,
    {
      get estimateHeight() {
        return estimate();
      },
      get overscan() {
        return overscan();
      },
    },
  );
  await nextFrames();
  const few = drawn().length;
  setOverscan(10);
  await nextFrames();
  expect(drawn().length).toBe(few + 10);
  setEstimate(90);
  await nextFrames();
  expect(scroller.scrollHeight).toBe(drawn().length * 45 + (count - drawn().length) * 90);
});
