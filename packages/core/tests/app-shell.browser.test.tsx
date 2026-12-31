import { render } from "@solidjs/web";
import { createSignal, Errored, flush, Show } from "solid-js";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { AppShell, createAppShellResize } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;

beforeAll(async () => {
  await new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
    document.head.append(stylesheet);
  });
});

afterAll(() => stylesheet.remove());

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const clean of cleanups.splice(0)) clean();
});

function shown(ui: () => ReturnType<typeof AppShell>): HTMLElement {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(ui, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  return host;
}

const handleIn = (host: HTMLElement) => {
  const handle = host.querySelector<HTMLElement>('[role="separator"]');
  if (handle === null) throw new Error("no handle");
  return handle;
};

const pointer = (on: EventTarget, type: string, clientX: number) =>
  on.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, pointerId: 1 }),
  );

test("a section that leaves the page during a drag gives the size back, tells no end and takes back the collapse it told", async () => {
  const heard: string[] = [];
  const resize = createAppShellResize({
    navbar: { collapseThreshold: 100 },
    onResizeEnd: () => heard.push("end"),
    onCollapseChange: (section, collapsed) => heard.push(`${section} ${collapsed}`),
  });
  const [isThere, setIsThere] = createSignal(true);
  const host = shown(() => (
    <AppShell navbar={{ width: 200, breakpoint: 1 }} resize={resize}>
      <Show when={isThere()}>
        <AppShell.Navbar>Files</AppShell.Navbar>
      </Show>
      <AppShell.Main>Text</AppShell.Main>
    </AppShell>
  ));
  pointer(handleIn(host), "pointerdown", 200);
  pointer(document, "pointermove", 50);
  flush();
  expect(resize.navbar.active()).toBe(true);

  setIsThere(false);
  flush();
  await Promise.resolve();
  flush();

  expect(resize.navbar.active()).toBe(false);
  expect(resize.navbar.size()).toBeUndefined();
  expect(heard).toEqual(["navbar true", "navbar false"]);
});

test("an AppShell refuses a copy of the controller, which holds no sizes", () => {
  const copy = { ...createAppShellResize({ navbar: {} }) };
  const host = shown(() => (
    <Errored fallback={(error) => String(error())}>
      <AppShell navbar={{ width: 200, breakpoint: 1 }} resize={copy}>
        <AppShell.Navbar>Files</AppShell.Navbar>
      </AppShell>
    </Errored>
  ));
  expect(host.textContent).toContain("Give AppShell the controller that createAppShellResize");
});
