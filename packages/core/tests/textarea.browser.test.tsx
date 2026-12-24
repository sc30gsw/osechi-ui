import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { Textarea } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  vi.restoreAllMocks();
});

function mounted(view: () => JSX.Element): HTMLTextAreaElement {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = "300px";
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  return host.querySelector("textarea") as HTMLTextAreaElement;
}

const lines = (count: number) =>
  Array.from({ length: count }, (_, at) => `line ${at + 1}`).join("\n");

const rowsOf = (area: HTMLTextAreaElement) => {
  const style = getComputedStyle(area);
  const px = (property: string) => Number.parseFloat(style.getPropertyValue(property));
  const around =
    px("padding-top") + px("padding-bottom") + px("border-top-width") + px("border-bottom-width");
  return Math.round(((area.getBoundingClientRect().height - around) / px("line-height")) * 10) / 10;
};

const letters = 'local("Liberation Sans Narrow"), local("Liberation Sans"), local("Arial")';

async function loadLateFont(source: string): Promise<void> {
  const late = document.head.appendChild(document.createElement("style"));
  late.textContent = `@font-face { font-family: "Late"; src: ${source}; }`;
  cleanups.push(() => late.remove());
  await document.fonts.load('14px "Late"');
  await document.fonts.ready;
  await drawn();
}

const drawn = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

describe("an engine without field-sizing", () => {
  const mountedWithout = async (view: () => JSX.Element) => {
    const supports = CSS.supports.bind(CSS);
    vi.spyOn(CSS, "supports").mockImplementation((...query: [string, string?]) =>
      query[0].includes("field-sizing") ? false : supports(...(query as [string])),
    );
    const sheet = document.head.appendChild(document.createElement("style"));
    sheet.textContent = "textarea { field-sizing: fixed !important }";
    cleanups.push(() => sheet.remove());
    const area = mounted(view);
    await drawn();
    return area;
  };

  test("an autosize Textarea follows what the user types, from one row to maxRows", async () => {
    const area = await mountedWithout(() => <Textarea aria-label="Notes" autosize maxRows={4} />);
    expect(rowsOf(area), "empty").toBe(1);
    await userEvent.type(area, "one{Enter}two{Enter}three");
    expect(rowsOf(area), "three lines").toBe(3);
    await userEvent.type(area, "{Enter}four{Enter}five");
    expect(rowsOf(area), "five lines").toBe(4);
    await userEvent.clear(area);
    expect(rowsOf(area), "cleared").toBe(1);
  });

  test("an autosize Textarea keeps minRows, follows its value and its width, and keeps its height as its style changes", async () => {
    const [value, setValue] = createSignal("one");
    const [resize, setResize] = createSignal<"none" | "vertical">("none");
    const area = await mountedWithout(() => (
      <Textarea aria-label="Notes" autosize minRows={2} value={value()} resize={resize()} />
    ));
    expect(rowsOf(area), "one line").toBe(2);
    setValue(lines(5));
    flush();
    expect(rowsOf(area), "five lines").toBe(5);
    setResize("vertical");
    flush();
    expect(rowsOf(area), "after a new style").toBe(5);
    setValue("The quick brown fox jumps over the lazy dog. ".repeat(6));
    flush();
    const wide = rowsOf(area);
    (area.closest("div[style*=width]") as HTMLElement).style.width = "150px";
    await drawn();
    expect(rowsOf(area), "narrow").toBeGreaterThan(wide * 1.5);
  });

  const cutOff = (area: HTMLTextAreaElement) => area.scrollHeight - area.clientHeight;

  test("an autosize Textarea cuts no text off when what it renders changes, and gives the space back", async () => {
    const [props, setProps] = createSignal<Library.TextareaProps>({});
    const area = await mountedWithout(() => (
      <Textarea aria-label="Notes" autosize defaultValue={lines(5)} {...props()} />
    ));
    const height = () => area.getBoundingClientRect().height;
    const own = height();
    for (const change of [
      { size: "xl" },
      { size: 70 },
      { bottomSection: "0/500" },
      { unstyled: true, styles: { input: { padding: "12px" } } },
      { styles: { input: { "line-height": "3" } } },
    ] as const) {
      setProps(change);
      flush();
      await drawn();
      expect(cutOff(area), `cut off by ${JSON.stringify(change)}`).toBeLessThanOrEqual(0);
      expect(height(), `grown by ${JSON.stringify(change)}`).toBeGreaterThan(own);
      setProps({});
      flush();
      await drawn();
      expect(height(), `after ${JSON.stringify(change)}`).toBe(own);
    }
    setProps({ variant: "unstyled" });
    flush();
    await drawn();
    expect(height(), "no padding and no border").toBeLessThan(own);
  });

  test("an empty autosize Textarea follows its placeholder", async () => {
    const [placeholder, setPlaceholder] = createSignal(lines(1));
    const area = await mountedWithout(() => (
      <Textarea aria-label="Notes" autosize placeholder={placeholder()} />
    ));
    setPlaceholder(lines(3));
    flush();
    await drawn();
    expect(rowsOf(area), "three lines").toBe(3);
  });

  test("an autosize Textarea follows a font that loads after it", async () => {
    const area = await mountedWithout(() => (
      <Textarea
        aria-label="Notes"
        autosize
        defaultValue={"The quick brown fox jumps over the lazy dog. ".repeat(6)}
        styles={{ input: { "font-family": "Late, monospace" } }}
      />
    ));
    const before = rowsOf(area);
    await loadLateFont(letters);
    expect(rowsOf(area), "narrower letters take fewer rows").toBeLessThan(before);
    expect(cutOff(area), "nothing cut off").toBeLessThanOrEqual(0);
  });

  test("the rows given to an autosize Textarea do not hold its height up", async () => {
    const [autosize, setAutosize] = createSignal(true);
    const area = await mountedWithout(() => (
      <Textarea aria-label="Notes" autosize={autosize()} rows={5} />
    ));
    expect(rowsOf(area), "empty").toBe(1);
    await userEvent.type(area, "one{Enter}two");
    expect(rowsOf(area), "two lines").toBe(2);
    setAutosize(false);
    flush();
    expect(rowsOf(area), "without autosize").toBe(5);
  });

  test("an autosize Textarea with minRows={0} is one row high while it is empty", async () => {
    const area = await mountedWithout(() => <Textarea aria-label="Notes" autosize minRows={0} />);
    expect(rowsOf(area)).toBe(1);
  });

  test("a height the user drags an autosize Textarea to stays until its text or its look changes", async () => {
    const [size, setSize] = createSignal("sm");
    const area = await mountedWithout(() => (
      <Textarea aria-label="Notes" autosize resize="vertical" size={size()} />
    ));
    area.style.height = "200px";
    await drawn();
    expect(area.getBoundingClientRect().height, "dragged").toBe(200);
    setSize("md");
    flush();
    await drawn();
    expect(rowsOf(area), "another size").toBe(1);
  });
});

test.each([[false], [true]])(
  "a Textarea with autosize={%s} keeps what the user types when its app holds the value",
  async (autosize) => {
    const [value, setValue] = createSignal("");
    const area = mounted(() => (
      <Textarea
        aria-label="Notes"
        autosize={autosize}
        value={value()}
        onInput={(event) => setValue(event.currentTarget.value)}
      />
    ));
    await userEvent.type(area, "one{Enter}two");
    expect([value(), area.value]).toEqual(["one\ntwo", "one\ntwo"]);
    await userEvent.clear(area);
    expect([value(), area.value]).toEqual(["", ""]);
  },
);

test("an app that takes its value away empties a Textarea, which then keeps what the user types, with no warning", async () => {
  const warn = vi.spyOn(console, "warn");
  const [value, setValue] = createSignal<string | undefined>("one");
  const area = mounted(() => <Textarea aria-label="Notes" value={value()} />);
  setValue(undefined);
  flush();
  expect(area.value, "emptied").toBe("");
  await userEvent.type(area, "two");
  expect(area.value, "typed").toBe("two");
  setValue("three");
  flush();
  expect(area.value, "held again").toBe("three");
  expect(warn).not.toHaveBeenCalled();
});

test("a Textarea follows a font that loads after it", async () => {
  const text = "The quick brown fox jumps over the lazy dog. ".repeat(6);
  const area = mounted(() => (
    <Textarea
      aria-label="Notes"
      autosize
      defaultValue={text}
      styles={{ input: { "font-family": "Late, monospace" } }}
    />
  ));
  const before = rowsOf(area);
  await loadLateFont(letters);
  expect(rowsOf(area), "narrower letters take fewer rows").toBeLessThan(before);
});

test("an autosize Textarea hides nothing the user types under a bottom section", async () => {
  const area = mounted(() => <Textarea aria-label="Notes" autosize bottomSection="0/500" />);
  await userEvent.type(area, "one{Enter}two{Enter}three");
  expect(area.scrollHeight, "nothing cut off").toBeLessThanOrEqual(area.clientHeight + 1);
  const section = area.parentElement?.querySelector(".osechi-Textarea-bottomSection");
  const { bottom } = area.getBoundingClientRect();
  const room = Number.parseFloat(getComputedStyle(area).paddingBottom);
  expect(section?.getBoundingClientRect().top, "the text ends over it").toBeGreaterThanOrEqual(
    bottom - room - 1,
  );
});
