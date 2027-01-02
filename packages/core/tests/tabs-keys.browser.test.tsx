import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Tabs } = (await import("#/dist/index.js")) as typeof Library;

function press(target: HTMLElement, key: string) {
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

function mountTabs(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return (name: string) =>
    [...host.querySelectorAll<HTMLElement>('[role="tab"]')].find(
      (tab) => tab.textContent === name,
    ) as HTMLElement;
}

const fourTabs = () => (
  <Tabs defaultValue="A">
    <Tabs.List>
      <Tabs.Tab value="A">A</Tabs.Tab>
      <Tabs.Tab value="B" hidden>
        B
      </Tabs.Tab>
      <Tabs.Tab value="C" disabled>
        C
      </Tabs.Tab>
      <Tabs.Tab value="D">D</Tabs.Tab>
    </Tabs.List>
  </Tabs>
);

test.for(["with checkVisibility", "without checkVisibility"])(
  "Tabs ArrowRight goes past a hidden tab and a disabled one, in a browser %s",
  (browser) => {
    if (browser === "without checkVisibility") {
      const own = Object.getOwnPropertyDescriptor(
        Element.prototype,
        "checkVisibility",
      ) as PropertyDescriptor;
      Object.defineProperty(Element.prototype, "checkVisibility", { ...own, value: undefined });
      onTestFinished(() => void Object.defineProperty(Element.prototype, "checkVisibility", own));
    }
    const tab = mountTabs(fourTabs);
    tab("A").focus();
    press(tab("A"), "ArrowRight");
    flush();
    expect(document.activeElement).toBe(tab("D"));
    expect(tab("D").ariaSelected).toBe("true");
  },
);

test("Tabs steps from a focused tab that is hidden just then", () => {
  const tab = mountTabs(fourTabs);
  tab("A").focus();
  tab("A").hidden = true;
  press(tab("A"), "ArrowRight");
  expect(document.activeElement).toBe(tab("D"));
});

test("Tabs ArrowLeft goes past a disabled tab to the next one in a page read from right to left", () => {
  const tab = mountTabs(() => (
    <div dir="rtl">
      <Tabs defaultValue="A">
        <Tabs.List>
          <Tabs.Tab value="A">A</Tabs.Tab>
          <Tabs.Tab value="B" disabled>
            B
          </Tabs.Tab>
          <Tabs.Tab value="C">C</Tabs.Tab>
          <Tabs.Tab value="D">D</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </div>
  ));
  tab("A").focus();
  press(tab("A"), "ArrowLeft");
  expect(document.activeElement).toBe(tab("C"));
});

test("Tabs leaves a key pressed in a field of its list to the field", () => {
  const tab = mountTabs(() => (
    <Tabs defaultValue="B">
      <Tabs.List>
        <Tabs.Tab value="A" disabled>
          A
        </Tabs.Tab>
        <Tabs.Tab value="B">B</Tabs.Tab>
        <input aria-label="find a tab" />
      </Tabs.List>
    </Tabs>
  ));
  const field = tab("B").parentElement?.querySelector("input") as HTMLInputElement;
  field.focus();
  const notPrevented = field.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }),
  );
  expect(document.activeElement).toBe(field);
  expect(notPrevented).toBe(true);
});

test("Tabs that lets a tab be deselected keeps the selected tab a key reaches past a disabled one", () => {
  const tab = mountTabs(() => (
    <Tabs defaultValue="C" allowTabDeactivation>
      <Tabs.List>
        <Tabs.Tab value="A">A</Tabs.Tab>
        <Tabs.Tab value="B" disabled>
          B
        </Tabs.Tab>
        <Tabs.Tab value="C">C</Tabs.Tab>
      </Tabs.List>
    </Tabs>
  ));
  tab("A").focus();
  press(tab("A"), "ArrowRight");
  flush();
  expect(document.activeElement).toBe(tab("C"));
  expect(tab("C").ariaSelected).toBe("true");
});

test("an arrow key past a disabled tab reaches an element of the app that stands as a tab, and selects nothing", () => {
  const errors: unknown[] = [];
  const failed = (event: ErrorEvent) => errors.push(event.error);
  window.addEventListener("error", failed);
  onTestFinished(() => window.removeEventListener("error", failed));
  const tab = mountTabs(() => (
    <Tabs defaultValue="A">
      <Tabs.List>
        <Tabs.Tab value="A">A</Tabs.Tab>
        <Tabs.Tab value="B" disabled>
          B
        </Tabs.Tab>
        <button role="tab" type="button">
          Add
        </button>
      </Tabs.List>
    </Tabs>
  ));
  tab("A").focus();
  press(tab("A"), "ArrowRight");
  flush();
  expect(document.activeElement).toBe(tab("Add"));
  expect(tab("A").ariaSelected).toBe("true");
  expect(errors).toEqual([]);
});

test("an arrow key moves through the Tabs of a modal dialog whose page around it is inert", () => {
  const tab = mountTabs(() => (
    <div inert>
      <dialog>
        <Tabs defaultValue="A">
          <Tabs.List>
            <Tabs.Tab value="A">A</Tabs.Tab>
            <Tabs.Tab value="B">B</Tabs.Tab>
          </Tabs.List>
        </Tabs>
      </dialog>
    </div>
  ));
  tab("A").closest("dialog")?.showModal();
  tab("A").focus();
  press(tab("A"), "ArrowRight");
  flush();
  expect([document.activeElement, tab("B").ariaSelected]).toEqual([tab("B"), "true"]);
});
