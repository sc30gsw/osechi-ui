import { Portal, render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { Accordion, Radio, Tabs } = (await import("#/dist/index.js")) as typeof Library;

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
  flush();
  const [first] = host.querySelectorAll<HTMLElement>("[data-accordion-control] span");
  first.focus();
  press(first, "ArrowDown");
  expect(document.activeElement?.textContent).toBe("B");

  dispose();
  host.remove();
});

test("arrow keys move in an Accordion, Tabs and Radio.Cards of a modal dialog that an inert part of the page holds", async () => {
  const host = document.createElement("div");
  host.inert = true;
  document.body.append(host);
  const dispose = render(
    () => (
      <dialog aria-label="Settings">
        <Accordion>
          <Accordion.Item value="a">
            <Accordion.Control>A</Accordion.Control>
          </Accordion.Item>
          <Accordion.Item value="b">
            <Accordion.Control>B</Accordion.Control>
          </Accordion.Item>
        </Accordion>
        <Tabs defaultValue="one">
          <Tabs.List aria-label="Pages">
            <Tabs.Tab value="one">One</Tabs.Tab>
            <Tabs.Tab value="two">Two</Tabs.Tab>
          </Tabs.List>
        </Tabs>
        <Radio.Group defaultValue="red" aria-label="Colour">
          <Radio.Card value="red">Red</Radio.Card>
          <Radio.Card value="blue">Blue</Radio.Card>
        </Radio.Group>
      </dialog>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  host.querySelector("dialog")?.showModal();
  const reached = async (selector: string, key: string) => {
    const [first] = host.querySelectorAll<HTMLElement>(selector);
    first?.focus();
    expect(document.activeElement).toBe(first);
    await userEvent.keyboard(key);
    return document.activeElement?.textContent;
  };
  expect(await reached("[data-accordion-control]", "{ArrowDown}")).toBe("B");
  expect(await reached('[role="tab"]', "{ArrowRight}")).toBe("Two");
  expect(await reached('[role="radio"]', "{ArrowDown}")).toBe("Blue");
});

test("an arrow key on a control that the app draws outside its Accordion moves nothing and throws nothing", () => {
  const thrown: unknown[] = [];
  const caught = (event: ErrorEvent) => {
    event.preventDefault();
    thrown.push(event.error);
  };
  const host = document.body.appendChild(document.createElement("div"));
  const elsewhere = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Accordion>
        <Accordion.Item value="a">
          <Portal mount={elsewhere}>
            <Accordion.Control>A</Accordion.Control>
          </Portal>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Control>B</Accordion.Control>
        </Accordion.Item>
      </Accordion>
    ),
    host,
  );
  window.addEventListener("error", caught);
  onTestFinished(() => {
    window.removeEventListener("error", caught);
    dispose();
    host.remove();
    elsewhere.remove();
  });
  flush();
  const control = elsewhere.querySelector("button") as HTMLButtonElement;
  control.focus();
  press(control, "ArrowDown");
  expect(thrown).toEqual([]);
  expect(document.activeElement).toBe(control);
});

test("an arrow key with a modifier moves nothing between the controls of an Accordion", () => {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Accordion>
        {["A", "B"].map((name) => (
          <Accordion.Item value={name}>
            <Accordion.Control>{name}</Accordion.Control>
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
  const [first] = host.querySelectorAll<HTMLElement>("[data-accordion-control]");
  first.focus();
  for (const held of ["altKey", "ctrlKey", "metaKey", "shiftKey"]) {
    const event = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      [held]: true,
      bubbles: true,
      cancelable: true,
    });
    first.dispatchEvent(event);
    expect([document.activeElement, event.defaultPrevented], held).toEqual([first, false]);
  }
});
