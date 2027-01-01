import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Tabs } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

function shown(tabs: () => JSX.Element, allowTabDeactivation = false) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <>
        <button type="button">Before</button>
        <Tabs defaultValue="one" allowTabDeactivation={allowTabDeactivation}>
          <Tabs.List aria-label="Pages">{tabs()}</Tabs.List>
        </Tabs>
        <button type="button">After</button>
      </>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const tab = host.querySelector('[role="tab"]') as HTMLElement;
  const left: EventTarget[] = [];
  tab.addEventListener("blur", () => left.push(tab));
  return { host, tab, timesLeft: () => left.length };
}

const pageWithAnIcon = () =>
  shown(() => (
    <Tabs.Tab value="one">
      <b data-testid="inside">One</b>
    </Tabs.Tab>
  ));

const focused = () => document.activeElement?.textContent;

test("Shift and Tab after a press inside a tab go to what is before the tab", async () => {
  const { host } = pageWithAnIcon();
  await userEvent.click(host.querySelector('[data-testid="inside"]') as HTMLElement);
  expect(focused()).toBe("One");
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(focused()).toBe("Before");
});

test("a tab lets the focus go once for each key that leaves it, and for no other key", async () => {
  const { host, tab, timesLeft } = pageWithAnIcon();
  await userEvent.click(host.querySelector('[data-testid="inside"]') as HTMLElement);
  for (const key of ["a", "{Shift>}b{/Shift}"]) await userEvent.keyboard(key);
  expect(timesLeft()).toBe(0);
  await userEvent.keyboard("{Tab}");
  expect([focused(), timesLeft()]).toEqual(["After", 1]);
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(document.activeElement).toBe(tab);
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect([focused(), timesLeft()]).toEqual(["Before", 2]);
});

test("a press on the edge of a tab, or none, leaves Shift and Tab to the browser", () => {
  const { tab, timesLeft } = pageWithAnIcon();
  const goesBack = () =>
    tab.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }),
    );
  tab.focus();
  goesBack();
  tab.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  goesBack();
  expect(timesLeft()).toBe(0);
});

test("Enter on a link tab presses it once", async () => {
  let presses = 0;
  const { tab } = shown(() => (
    <Tabs.Tab value="one" component="a" href="#one" onClick={() => (presses += 1)}>
      One
    </Tabs.Tab>
  ));
  tab.focus();
  await userEvent.keyboard("{Enter}");
  expect(presses).toBe(1);
});

test("a disabled tab that is no button says that it is disabled", () => {
  const { tab } = shown(() => (
    <Tabs.Tab value="one" component="a" disabled>
      One
    </Tabs.Tab>
  ));
  expect(tab.getAttribute("aria-disabled")).toBe("true");
});

test("Shift and Tab after a press inside a tab leave the tab once, and the page does not scroll to it", () => {
  const { host, tab, timesLeft } = pageWithAnIcon();
  Object.assign(host.style, { height: "60px", overflow: "auto" });
  host.append(Object.assign(document.createElement("div"), { style: "height: 2000px" }));
  tab.focus();
  host.querySelector("b")?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  host.scrollTop = 1000;
  for (const key of ["a", "Tab"]) {
    tab.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey: true, bubbles: true }));
  }
  expect([timesLeft(), host.scrollTop]).toEqual([1, 1000]);
  expect(document.activeElement).toBe(tab);
});

test("a press that deselects a tab gives it the focus and does not scroll to it", () => {
  const { host, tab } = shown(() => <Tabs.Tab value="one">One</Tabs.Tab>, true);
  Object.assign(host.style, { height: "60px", overflow: "auto" });
  host.append(Object.assign(document.createElement("div"), { style: "height: 2000px" }));
  host.scrollTop = 1000;
  tab.click();
  flush();
  expect(tab.ariaSelected).toBe("false");
  expect(document.activeElement).toBe(tab);
  expect(host.scrollTop).toBe(1000);
});
