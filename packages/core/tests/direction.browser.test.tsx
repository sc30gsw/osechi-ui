import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { createDirection, DirectionProvider } = (await import("#/dist/index.js")) as typeof Library;

type Controls = ReturnType<typeof Library.createDirection>;

const html = document.documentElement;

function mounted(view: () => unknown) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view as () => never, host);
  flush();
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function reader() {
  const read: { controls?: Controls } = {};
  const Reader = () => {
    read.controls = createDirection();
    return <output>{read.controls.dir()}</output>;
  };
  const controls = () => {
    if (read.controls === undefined) throw new Error("The reader has not rendered.");
    return read.controls;
  };
  return { Reader, controls };
}

const shown = (host: HTMLElement) => host.querySelector("output")?.textContent;

beforeEach(() => html.removeAttribute("dir"));
afterEach(() => html.removeAttribute("dir"));

test("outside a provider the direction is ltr and its setters change nothing", () => {
  const { Reader, controls } = reader();
  using page = mounted(() => <Reader />);
  expect(controls().dir()).toBe("ltr");
  controls().setDirection("rtl");
  controls().toggleDirection();
  flush();
  expect(controls().dir()).toBe("ltr");
  expect(shown(page.host)).toBe("ltr");
  expect(html.hasAttribute("dir")).toBe(false);
});

test("a provider gives initialDirection while <html> has no dir, and writes none on it", async () => {
  const { Reader, controls } = reader();
  using page = mounted(() => (
    <DirectionProvider initialDirection="rtl">
      <Reader />
    </DirectionProvider>
  ));
  await expect.poll(() => shown(page.host)).toBe("rtl");
  expect(controls().dir()).toBe("rtl");
  expect(html.hasAttribute("dir")).toBe(false);
});

test("a provider renders its children with no element of its own and defaults to ltr", () => {
  const { Reader, controls } = reader();
  using page = mounted(() => (
    <DirectionProvider>
      <Reader />
    </DirectionProvider>
  ));
  expect(page.host.firstElementChild?.localName).toBe("output");
  expect(controls().dir()).toBe("ltr");
});

test("on mount a provider takes the dir of <html> over initialDirection", async () => {
  html.setAttribute("dir", "rtl");
  const { Reader, controls } = reader();
  using page = mounted(() => (
    <DirectionProvider initialDirection="ltr">
      <Reader />
    </DirectionProvider>
  ));
  await expect.poll(() => shown(page.host)).toBe("rtl");
  expect(controls().dir()).toBe("rtl");
});

test("on mount a provider keeps initialDirection when the dir of <html> is not ltr or rtl", async () => {
  html.setAttribute("dir", "auto");
  const { Reader } = reader();
  using page = mounted(() => (
    <DirectionProvider initialDirection="rtl">
      <Reader />
    </DirectionProvider>
  ));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(shown(page.host)).toBe("rtl");
  expect(html.getAttribute("dir")).toBe("auto");
});

test("a provider follows each later change of the dir of <html>, and ignores a value that is not a direction", async () => {
  const { Reader } = reader();
  using page = mounted(() => (
    <DirectionProvider>
      <Reader />
    </DirectionProvider>
  ));
  await new Promise((resolve) => setTimeout(resolve, 50));
  html.setAttribute("dir", "rtl");
  await expect.poll(() => shown(page.host)).toBe("rtl");
  html.setAttribute("dir", "ltr");
  await expect.poll(() => shown(page.host)).toBe("ltr");
  html.setAttribute("dir", "rtl");
  await expect.poll(() => shown(page.host)).toBe("rtl");
  html.setAttribute("dir", "auto");
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(shown(page.host)).toBe("rtl");
});

test("with detectDirection false a provider ignores the dir of <html>, on mount and after", async () => {
  html.setAttribute("dir", "rtl");
  const { Reader, controls } = reader();
  using page = mounted(() => (
    <DirectionProvider detectDirection={false}>
      <Reader />
    </DirectionProvider>
  ));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(shown(page.host)).toBe("ltr");
  html.setAttribute("dir", "ltr");
  html.setAttribute("dir", "rtl");
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(shown(page.host)).toBe("ltr");
  controls().setDirection("rtl");
  flush();
  expect(shown(page.host)).toBe("rtl");
});

test("setDirection sets the direction and writes it on <html>, and toggleDirection flips it", async () => {
  const { Reader, controls } = reader();
  using page = mounted(() => (
    <DirectionProvider>
      <Reader />
    </DirectionProvider>
  ));
  controls().setDirection("rtl");
  flush();
  expect(shown(page.host)).toBe("rtl");
  expect(html.getAttribute("dir")).toBe("rtl");
  controls().toggleDirection();
  flush();
  expect(shown(page.host)).toBe("ltr");
  expect(html.getAttribute("dir")).toBe("ltr");
  controls().toggleDirection();
  flush();
  expect(controls().dir()).toBe("rtl");
  expect(html.getAttribute("dir")).toBe("rtl");
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(shown(page.host)).toBe("rtl");
});

test("setDirection writes dir on <html> each time, even when <html> already has that direction", async () => {
  html.setAttribute("dir", "rtl");
  const { Reader, controls } = reader();
  using _page = mounted(() => (
    <DirectionProvider detectDirection={false}>
      <Reader />
    </DirectionProvider>
  ));
  const writes: MutationRecord[] = [];
  const watching = new MutationObserver((records) => writes.push(...records));
  watching.observe(html, { attributeFilter: ["dir"], attributeOldValue: true });
  controls().setDirection("rtl");
  flush();
  await new Promise((resolve) => setTimeout(resolve, 0));
  watching.disconnect();
  expect(writes.map((write) => write.oldValue)).toEqual(["rtl"]);
  expect(html.getAttribute("dir")).toBe("rtl");
  expect(controls().dir()).toBe("rtl");
});

test("a provider stops following <html> once it is disposed", async () => {
  const { Reader, controls } = reader();
  const page = mounted(() => (
    <DirectionProvider>
      <Reader />
    </DirectionProvider>
  ));
  await new Promise((resolve) => setTimeout(resolve, 50));
  const read = controls();
  page[Symbol.dispose]();
  html.setAttribute("dir", "rtl");
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(read.dir()).toBe("ltr");
});
