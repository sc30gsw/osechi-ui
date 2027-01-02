import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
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

const noRoomAroundAPlaceholder = document.head.appendChild(document.createElement("style"));
noRoomAroundAPlaceholder.textContent = `
  textarea:placeholder-shown:not(
    [style*="placeholder-height: "],
    [style*=" height: "]:not([style*=" height: auto"])
  ) {
    box-sizing: border-box !important;
    height: 4lh !important;
  }
  textarea[style*="placeholder-height: "]::placeholder {
    font-size: 0 !important;
  }
`;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  expect(document.body.querySelector(":scope > textarea"), "a textarea left behind").toBeNull();
});

const drawn = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

const lines = (count: number) =>
  Array.from({ length: count }, (_, at) => `line ${at + 1}`).join("\n");

function mounted(given: Library.TextareaProps) {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = "300px";
  const [props, setProps] = createSignal(given);
  const dispose = render(() => <Textarea aria-label="Notes" autosize {...props()} />, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  return {
    area: host.querySelector("textarea") as HTMLTextAreaElement,
    host,
    update: (change: Library.TextareaProps) => {
      setProps({ ...given, ...change });
      flush();
      return drawn();
    },
  };
}

const heightOf = (area: HTMLTextAreaElement) => area.getBoundingClientRect().height;

const heightOfValue = (text: string, props: Library.TextareaProps = {}) =>
  heightOf(mounted({ ...props, defaultValue: text }).area);

test("an empty autosize Textarea on a page that is hidden as it mounts is as high as its placeholder once the page is shown", async () => {
  document.body.style.display = "none";
  cleanups.push(() => document.body.style.removeProperty("display"));
  const { area } = mounted({ placeholder: lines(4) });
  await drawn();
  document.body.style.removeProperty("display");
  await drawn();
  await drawn();
  expect(heightOf(area)).toBe(heightOfValue(lines(4)));
});

test("an empty autosize Textarea is as high as its placeholder would be as its text, and gives the height back to a value", async () => {
  const { area } = mounted({ placeholder: lines(4) });
  expect(heightOf(area), "at once").toBe(heightOfValue(lines(4)));
  await userEvent.type(area, "a");
  expect(heightOf(area), "a value").toBe(heightOfValue("a"));
  await userEvent.clear(area);
  expect(heightOf(area), "cleared").toBe(heightOfValue(lines(4)));
});

test("an empty autosize Textarea follows a placeholder that comes, changes and goes", async () => {
  const { area, update } = mounted({});
  await update({ placeholder: lines(4) });
  expect(heightOf(area), "four lines").toBe(heightOfValue(lines(4)));
  await update({ placeholder: lines(5) });
  expect(heightOf(area), "five lines").toBe(heightOfValue(lines(5)));
  await update({});
  expect(heightOf(area), "none").toBe(heightOfValue(""));
});

test("an empty autosize Textarea follows a placeholder that wraps as its place gets narrow", async () => {
  const placeholder = "The quick brown fox jumps over the lazy dog. ".repeat(4);
  const { area, host } = mounted({ placeholder });
  const wide = heightOf(area);
  host.style.width = "200px";
  await drawn();
  expect(heightOf(area)).toBeGreaterThan(wide);
  expect(area.scrollHeight - area.clientHeight, "cut off").toBeLessThanOrEqual(0);
});

test.each([1, 3])(
  "an autosize Textarea with a placeholder of %i rows follows a value a script writes and takes away",
  (rows) => {
    const { area } = mounted({ placeholder: lines(rows) });
    area.value = lines(8);
    expect(heightOf(area), "eight lines").toBe(heightOfValue(lines(8)));
    area.value = "";
    expect(heightOf(area), "taken away").toBe(heightOfValue(lines(rows)));
  },
);

test("a height the user drags an autosize Textarea to stays while the user types and clears", async () => {
  const { area } = mounted({ placeholder: lines(4), resize: "vertical" });
  await drawn();
  area.style.height = "200px";
  await drawn();
  expect(heightOf(area), "dragged").toBe(200);
  await userEvent.type(area, "a");
  await drawn();
  expect(heightOf(area), "typed").toBe(200);
  await userEvent.clear(area);
  await drawn();
  expect(heightOf(area), "cleared").toBe(200);
});

test.each<[around: string, props: Library.TextareaProps]>([
  ["a bottom section", { bottomSection: "0/500" }],
  ["padding of its own", { styles: { input: { padding: "30px" } } }],
])("an autosize Textarea with %s shows the whole of a placeholder of one row", (_around, props) => {
  const { area } = mounted({ ...props, placeholder: "Write" });
  expect(heightOf(area)).toBe(heightOfValue("Write", props));
});

test("a placeholder higher than maxRows stops at maxRows", () => {
  const { area } = mounted({ placeholder: lines(6), maxRows: 5 });
  expect(heightOf(area)).toBe(heightOfValue(lines(5)));
});
