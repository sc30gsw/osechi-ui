import { render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { Table } = (await import("#/dist/index.js")) as typeof Library;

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

function mounted(view: Parameters<typeof render>[0]) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  return host;
}

const rowsOf = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>("tr")];
const fillOf = (row: Element | undefined) => getComputedStyle(row as Element).backgroundColor;
const clear = "rgba(0, 0, 0, 0)";
const given = "rgb(1, 2, 3)";

const crops = () => (
  <>
    <Table.Thead>
      <Table.Tr>
        <Table.Th>Crop</Table.Th>
      </Table.Tr>
    </Table.Thead>
    <Table.Tbody>
      <For each={["Basil", "Mint"]}>
        {(name) => (
          <Table.Tr>
            <Table.Td>{name}</Table.Td>
          </Table.Tr>
        )}
      </For>
    </Table.Tbody>
  </>
);

test.each(["default", "transparent"] as const)(
  "in the %s variant highlightOnHover fills the row of the body under the pointer, a striped one too, and no row of the header",
  async (variant) => {
    const [color, setColor] = createSignal<Library.TableProps["highlightOnHoverColor"]>(given);
    const host = mounted(() => (
      <Table variant={variant} striped highlightOnHover highlightOnHoverColor={color()}>
        {crops()}
      </Table>
    ));
    const [head, striped, plain] = rowsOf(host) as [HTMLElement, HTMLElement, HTMLElement];
    const stripe = fillOf(striped);
    expect(stripe).not.toBe(clear);
    for (const row of [striped, plain]) {
      await userEvent.hover(row);
      expect(fillOf(row)).toBe(given);
    }
    await userEvent.hover(head);
    expect([head, striped, plain].map(fillOf)).toEqual([clear, stripe, clear]);
    setColor(undefined);
    flush();
    await userEvent.hover(striped);
    expect([stripe, clear, given]).not.toContain(fillOf(striped));
    await userEvent.hover(plain);
    expect([stripe, clear, given]).not.toContain(fillOf(plain));
  },
);

test("without highlightOnHover the row under the pointer keeps its fill", async () => {
  const host = mounted(() => <Table highlightOnHoverColor={given}>{crops()}</Table>);
  const row = rowsOf(host)[1] as HTMLElement;
  await userEvent.hover(row);
  expect(fillOf(row)).toBe(clear);
});

test("a change of a setting keeps every row and cell the element it was, with what the user typed", () => {
  const [striped, setStriped] = createSignal(false);
  const host = mounted(() => (
    <Table striped={striped()} withColumnBorders={striped()}>
      <Table.Tbody>
        <Table.Tr>
          <Table.Td>
            <input aria-label="Note" />
          </Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ));
  const parts = () => [...host.querySelectorAll("table, tbody, tr, td, input")];
  const before = parts();
  (host.querySelector("input") as HTMLInputElement).value = "Water it";
  setStriped(true);
  flush();
  expect(rowsOf(host)[0]?.dataset["striped"]).toBe("odd");
  expect(parts()).toEqual(before);
  expect(host.querySelector("input")?.value).toBe("Water it");
});

test("one element in data is made once and shows once", () => {
  let made = 0;
  const Mark = () => {
    made += 1;
    return <b>!</b>;
  };
  const [striped, setStriped] = createSignal(false);
  const host = mounted(() => (
    <Table
      striped={striped()}
      data={{ caption: <Mark />, head: [<Mark />], body: [[<Mark />]], foot: [<Mark />] }}
    />
  ));
  setStriped(true);
  flush();
  expect([made, host.querySelectorAll("b").length]).toEqual([4, 4]);
});

test("a Table.DataRenderer with no data draws nothing, and its parts once the data comes", () => {
  const [data, setData] = createSignal<Library.TableData | undefined>(undefined);
  const host = mounted(() => (
    <Table>
      <Table.DataRenderer data={data()} />
    </Table>
  ));
  expect(host.querySelector("table")?.childElementCount).toBe(0);
  setData({ caption: "Crops", head: ["Name"], body: [["Rice"]], foot: ["One crop"] });
  flush();
  const tags = [...(host.querySelector("table")?.children ?? [])].map(({ tagName }) => tagName);
  expect(tags).toEqual(["CAPTION", "THEAD", "TBODY", "TFOOT"]);
  setData(undefined);
  flush();
  expect(host.querySelector("table")?.childElementCount).toBe(0);
});

test("only a native container scrolls its root, for a ScrollArea scrolls its own viewport", () => {
  const overflowOf = (type?: "native" | "scrollarea") => {
    const host = mounted(() => (
      <Table.ScrollContainer minWidth={500} type={type}>
        <Table>{crops()}</Table>
      </Table.ScrollContainer>
    ));
    return getComputedStyle(host.firstElementChild as Element).overflowX;
  };
  expect([overflowOf(), overflowOf("scrollarea"), overflowOf("native")]).toEqual([
    "hidden",
    "hidden",
    "auto",
  ]);
});
