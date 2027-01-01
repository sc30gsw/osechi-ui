import { render, type JSX } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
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

  test("an autosize Textarea takes its height back with a line the app refuses", async () => {
    const area = await mountedWithout(() => (
      <Textarea aria-label="Notes" autosize value="one" onInput={() => {}} />
    ));
    await userEvent.type(area, "{Enter}");
    await drawn();
    expect([area.value, rowsOf(area)]).toEqual(["one", 1]);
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
      { unstyled: true, styles: { input: { padding: "40px" } } },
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

  const mountedForALateFont = async () => {
    const area = await mountedWithout(() => (
      <Textarea
        aria-label="Notes"
        autosize
        defaultValue={"The quick brown fox jumps over the lazy dog. ".repeat(6)}
        styles={{ input: { "font-family": "Late, monospace" } }}
      />
    ));
    await drawn();
    return area;
  };

  test("an autosize Textarea follows a font that loads after it", async () => {
    const area = await mountedForALateFont();
    const before = rowsOf(area);
    await loadLateFont(letters);
    expect(rowsOf(area), "narrower letters take fewer rows").toBeLessThan(before);
    expect(cutOff(area), "nothing cut off").toBeLessThanOrEqual(0);
  });

  const silenced = (...types: string[]) => {
    const listening = new AbortController();
    cleanups.push(() => listening.abort());
    for (const type of types) {
      document.fonts.addEventListener(type, (event) => event.stopImmediatePropagation(), {
        capture: true,
        signal: listening.signal,
      });
    }
  };

  test("an autosize Textarea follows a late font in an engine that never fires loadingdone", async () => {
    silenced("loadingdone");
    const area = await mountedForALateFont();
    const before = rowsOf(area);
    await loadLateFont(letters);
    expect(rowsOf(area), "narrower letters take fewer rows").toBeLessThan(before);
  });

  test("an autosize Textarea follows a font that is loading as it mounts in an engine that fires no font event", async () => {
    silenced("loading", "loadingdone");
    const loaded = Promise.withResolvers<FontFaceSet>();
    vi.spyOn(document.fonts, "status", "get").mockReturnValue("loading");
    const ready = vi.spyOn(document.fonts, "ready", "get").mockReturnValue(loaded.promise);
    const area = await mountedForALateFont();
    const before = rowsOf(area);
    ready.mockRestore();
    await loadLateFont(letters);
    loaded.resolve(document.fonts);
    await drawn();
    expect(rowsOf(area), "narrower letters take fewer rows").toBeLessThan(before);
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

  test("a height the user drags an autosize Textarea to stays when a change leaves the text as high as it was", async () => {
    const [props, setProps] = createSignal<Library.TextareaProps>({});
    const area = await mountedWithout(() => (
      <Textarea aria-label="Notes" autosize resize="vertical" {...props()} />
    ));
    area.style.height = "200px";
    await drawn();
    for (const change of [{ disabled: true }, { description: "Up to 500 letters" }] as const) {
      setProps(change);
      flush();
      await drawn();
      expect(area.getBoundingClientRect().height, JSON.stringify(change)).toBe(200);
    }
  });

  test.each<[cause: string, change: Library.TextareaProps | undefined]>([
    ["a font that loads", undefined],
    ["disabled", { disabled: true }],
    ["a description", { description: "Up to 500 letters" }],
    ["a bottom section", { bottomSection: "0/500" }],
  ])(
    "an autosize Textarea low on a scrolled page leaves the scroll where it is on %s",
    async (_cause, change) => {
      const [props, setProps] = createSignal<Library.TextareaProps>({});
      await mountedWithout(() => (
        <>
          <div style={{ height: "3000px" }} />
          <Textarea aria-label="Notes" autosize defaultValue={lines(60)} {...props()} />
        </>
      ));
      cleanups.push(() => window.scrollTo(0, 0));
      window.scrollTo(0, document.documentElement.scrollHeight);
      await drawn();
      const before = window.scrollY;
      if (change === undefined) document.fonts.dispatchEvent(new Event("loading"));
      else setProps(change);
      flush();
      await drawn();
      expect(Math.abs(window.scrollY - before)).toBeLessThan(50);
    },
  );

  test("an autosize Textarea follows a form reset and a new default text", async () => {
    const [text, setText] = createSignal(lines(2));
    const area = await mountedWithout(() => (
      <form>
        <Textarea aria-label="Notes" autosize>
          {text()}
        </Textarea>
      </form>
    ));
    expect(rowsOf(area), "two lines").toBe(2);
    setText(lines(4));
    flush();
    await drawn();
    expect(rowsOf(area), "four lines").toBe(4);
    await userEvent.type(area, "{Enter}five{Enter}six");
    expect(rowsOf(area), "typed").toBe(6);
    area.form?.reset();
    await drawn();
    expect(rowsOf(area), "reset").toBe(4);
  });

  test("measuring an autosize Textarea leaves nothing on the page, and turning autosize off gives the height back", async () => {
    const [autosize, setAutosize] = createSignal(true);
    const area = await mountedWithout(() => (
      <Textarea aria-label="Notes" autosize={autosize()} defaultValue={lines(5)} />
    ));
    expect(rowsOf(area), "five lines").toBe(5);
    expect([...document.querySelectorAll("textarea")]).toEqual([area]);
    setAutosize(false);
    flush();
    expect(area.style.height).toBe("");
  });

  test("an autosize Textarea keeps what the user types when its app takes the value on change", async () => {
    const [value, setValue] = createSignal("");
    const area = await mountedWithout(() => (
      <Textarea
        aria-label="Notes"
        autosize
        value={value()}
        onChange={(event) => setValue(event.currentTarget.value)}
      />
    ));
    await userEvent.type(area, "one{Enter}two");
    expect([area.value, rowsOf(area)], "typed").toEqual(["one\ntwo", 2]);
    area.blur();
    flush();
    expect([value(), area.value], "taken").toEqual(["one\ntwo", "one\ntwo"]);
  });
});

test("an engine with field-sizing gets no height from a script", async () => {
  const area = mounted(() => <Textarea aria-label="Notes" autosize />);
  await userEvent.type(area, "one{Enter}two");
  await drawn();
  expect(rowsOf(area), "two lines").toBe(2);
  expect(area.style.height).toBe("");
});

test("a Textarea keeps what the user types when its app takes the value on change, with no warning", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  cleanups.push(() => void vi.useRealTimers());
  const said = vi.fn();
  vi.spyOn(console, "warn").mockImplementation(said);
  window.addEventListener("error", said);
  cleanups.push(() => window.removeEventListener("error", said));
  const [value, setValue] = createSignal("");
  const area = mounted(() => (
    <Textarea
      aria-label="Notes"
      value={value()}
      onChange={(event) => setValue(event.currentTarget.value)}
    />
  ));
  await userEvent.type(area, "abc");
  await vi.advanceTimersByTimeAsync(1500);
  expect(area.value, "typed").toBe("abc");
  area.blur();
  flush();
  expect([value(), area.value], "taken").toEqual(["abc", "abc"]);
  expect(said).not.toHaveBeenCalled();
});

test("a Textarea waits under Loading for a value that comes later", async () => {
  const arrival = Promise.withResolvers<string>();
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => {
    const text = createMemo(() => arrival.promise);
    return (
      <Loading fallback="Waiting">
        <Textarea aria-label="Notes" value={text()} />
      </Loading>
    );
  }, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  expect(host.textContent).toBe("Waiting");
  arrival.resolve("one");
  await expect.poll(() => host.querySelector("textarea")?.value).toBe("one");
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

test.each([
  [{}, "none"],
  [{ bottomSectionPointerEvents: "auto" }, "auto"],
] as const)(
  "a press on the bottom section of a Textarea given %o is taken as %s",
  (props, taken) => {
    const area = mounted(() => <Textarea aria-label="Notes" bottomSection="0/500" {...props} />);
    const section = area.parentElement?.querySelector(".osechi-Textarea-bottomSection");
    expect(section && getComputedStyle(section).pointerEvents).toBe(taken);
  },
);
