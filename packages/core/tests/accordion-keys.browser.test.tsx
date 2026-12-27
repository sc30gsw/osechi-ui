import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Accordion, Tabs } = (await import("#/dist/index.js")) as typeof Library;

function press(target: HTMLElement, key: string) {
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

function focusedName(controls: HTMLElement[]) {
  const index = controls.indexOf(document.activeElement as HTMLElement);
  return index === -1 ? document.activeElement?.textContent : controls[index]?.textContent;
}

test("Accordion ArrowDown lands on a control marked aria-disabled and skips a native disabled control", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion>
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
          <Accordion.Panel>A</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Control aria-disabled="true">B</Accordion.Control>
          <Accordion.Panel>B</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="c">
          <Accordion.Control disabled>C</Accordion.Control>
          <Accordion.Panel>C</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="d">
          <Accordion.Control>D</Accordion.Control>
          <Accordion.Panel>D</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  flush();
  const controls = [...host.querySelectorAll<HTMLButtonElement>("[data-accordion-control]")];
  expect(controls[1]?.getAttribute("aria-disabled")).toBe("true");
  expect(controls[1]?.matches(":disabled")).toBe(false);
  controls[1]?.focus();
  expect(document.activeElement).toBe(controls[1]);

  controls[0]?.focus();
  press(controls[0] as HTMLElement, "ArrowDown");
  expect(focusedName(controls)).toBe("B");

  press(controls[1] as HTMLElement, "ArrowDown");
  expect(focusedName(controls)).toBe("D");

  dispose();
  host.remove();
});

test("Accordion still steps a key a consumer already prevented, and ArrowLeft moves nothing", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion>
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
          <Accordion.Panel>A</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Control>B</Accordion.Control>
          <Accordion.Panel>B</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  flush();
  const controls = [...host.querySelectorAll<HTMLButtonElement>("[data-accordion-control]")];
  controls[0]?.focus();
  const prevented = new KeyboardEvent("keydown", {
    key: "ArrowDown",
    bubbles: true,
    cancelable: true,
  });
  prevented.preventDefault();
  controls[0]?.dispatchEvent(prevented);
  expect(focusedName(controls)).toBe("B");

  controls[0]?.focus();
  press(controls[0] as HTMLElement, "ArrowLeft");
  expect(focusedName(controls)).toBe("A");

  dispose();
  host.remove();
});

test("ArrowDown on an outer Accordion skips a nested Accordion's controls", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Accordion defaultValue="outer">
        <Accordion.Item value="outer">
          <Accordion.Control>Outer</Accordion.Control>
          <Accordion.Panel>
            <Accordion>
              <Accordion.Item value="inner">
                <Accordion.Control>Inner</Accordion.Control>
                <Accordion.Panel>Inner panel</Accordion.Panel>
              </Accordion.Item>
            </Accordion>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="outer2">
          <Accordion.Control>Outer2</Accordion.Control>
          <Accordion.Panel>Outer2</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  flush();
  const root = host.querySelector("[data-accordion]") as HTMLElement;
  const outer = [...root.querySelectorAll<HTMLButtonElement>("[data-accordion-control]")].filter(
    (each) => each.closest("[data-accordion]") === root,
  );
  outer[0]?.focus();
  press(outer[0] as HTMLElement, "ArrowDown");
  expect(document.activeElement).toBe(outer[1]);

  dispose();
  host.remove();
});

test("Tabs ArrowRight skips a tab marked aria-disabled", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Tabs defaultValue="one">
        <Tabs.List>
          <Tabs.Tab value="one">One</Tabs.Tab>
          <Tabs.Tab value="two" aria-disabled="true">
            Two
          </Tabs.Tab>
          <Tabs.Tab value="three">Three</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    ),
    host,
  );
  flush();
  const tabs = [...host.querySelectorAll<HTMLButtonElement>("[role='tab']")];
  tabs[0]?.focus();
  press(tabs[0] as HTMLElement, "ArrowRight");
  expect(document.activeElement).toBe(tabs[2]);

  dispose();
  host.remove();
});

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

test("Tabs leaves the arrow keys of a field in its list to the field", () => {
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
  const leaves = field.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }),
  );
  expect(document.activeElement).toBe(field);
  expect(leaves).toBe(true);
});

test("Accordion steps from a control for a key pressed on something in it", () => {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Accordion>
        {["A", "B"].map((name) => (
          <Accordion.Item value={name}>
            <Accordion.Control>
              <span tabindex={-1}>{name}</span>
            </Accordion.Control>
            <Accordion.Panel>{name}</Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const [first] = host.querySelectorAll<HTMLElement>("[data-accordion-control] span");
  first.focus();
  press(first, "ArrowDown");
  expect(document.activeElement?.textContent).toBe("B");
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
