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
  textarea:placeholder-shown:not([style*=" height: 1"]) {
    box-sizing: border-box !important;
    height: 4lh !important;
  }
`;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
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

const heightOfValue = (text: string) => heightOf(mounted({ defaultValue: text }).area);

test("an empty autosize Textarea is as high as its placeholder would be as its text, and gives the height back to a value", async () => {
  const { area } = mounted({ placeholder: lines(4) });
  expect(heightOf(area), "at once").toBe(heightOfValue(lines(4)));
  await userEvent.type(area, "a");
  expect([heightOf(area), area.style.height], "a value").toEqual([heightOfValue("a"), ""]);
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
  expect(area.style.height, "none").toBe("");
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

test("a placeholder of one row leaves the height to the stylesheet, so a value a script writes is followed", () => {
  const { area } = mounted({ placeholder: "Write here" });
  expect(area.style.height).toBe("");
  area.value = lines(6);
  expect(heightOf(area)).toBe(heightOfValue(lines(6)));
});

test("a placeholder higher than maxRows stops at maxRows", () => {
  const { area } = mounted({ placeholder: lines(6), maxRows: 5 });
  expect(heightOf(area)).toBe(heightOfValue(lines(5)));
});
