import { type JSX, render } from "@solidjs/web";
import { createSignal, Errored, flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { Toolbar } = (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function mounted(view: Parameters<typeof render>[0]) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  const named = (name: string) => {
    const found = [...host.querySelectorAll<HTMLElement>("button, a, input")].find(
      (each) => each.textContent === name || each.getAttribute("aria-label") === name,
    );
    if (found === undefined) throw new Error(`There is no ${name}.`);
    return found;
  };
  const stops = () =>
    [...host.querySelectorAll<HTMLElement>("[data-toolbar-toggle]")]
      .filter((each) => each.tabIndex === 0)
      .map((each) => each.textContent);
  return { host, named, stops };
}

const focused = () => document.activeElement?.textContent;

async function reaches(key: string, name: string) {
  await userEvent.keyboard(`{${key}}`);
  await expect.poll(focused).toBe(name);
}

const pressed = (element: HTMLElement) => element.getAttribute("aria-pressed");

const letters = () => (
  <>
    <Toolbar.Toggle>A</Toolbar.Toggle>
    <Toolbar.Toggle disabled>B</Toolbar.Toggle>
    <Toolbar.Group>
      <Toolbar.Toggle>C</Toolbar.Toggle>
    </Toolbar.Group>
    <Toolbar.Divider />
    <Toolbar.ToggleGroup type="single">
      <Toolbar.ToggleItem value="d">D</Toolbar.ToggleItem>
    </Toolbar.ToggleGroup>
  </>
);

test("the arrows, Home and End move over the toggles of every group, past a disabled one, and go round", async () => {
  const { named, stops } = mounted(() => <Toolbar aria-label="Letters">{letters()}</Toolbar>);
  expect(stops()).toEqual(["A"]);
  named("A").focus();
  await reaches("ArrowRight", "C");
  await reaches("ArrowRight", "D");
  await reaches("ArrowRight", "A");
  await reaches("ArrowLeft", "D");
  await reaches("Home", "A");
  await reaches("End", "D");
  expect(stops()).toEqual(["D"]);
});

test("without loop the arrows stop at the ends", async () => {
  const { named } = mounted(() => (
    <Toolbar aria-label="Letters" loop={false}>
      {letters()}
    </Toolbar>
  ));
  named("A").focus();
  await reaches("ArrowLeft", "A");
  await reaches("End", "D");
  await reaches("ArrowRight", "D");
});

test("a vertical toolbar takes the up and down arrows and leaves the other two", async () => {
  const { named } = mounted(() => (
    <Toolbar aria-label="Letters" orientation="vertical">
      {letters()}
    </Toolbar>
  ));
  named("A").focus();
  await reaches("ArrowRight", "A");
  await reaches("ArrowDown", "C");
  await reaches("ArrowUp", "A");
});

test("from right to left the left arrow goes to the next toggle", async () => {
  const { named } = mounted(() => (
    <div dir="rtl">
      <Toolbar aria-label="Letters">{letters()}</Toolbar>
    </div>
  ));
  named("A").focus();
  await reaches("ArrowLeft", "C");
  await reaches("ArrowRight", "A");
});

test("Tab enters at the toggle that had the focus last, and any other control keeps its own stop", async () => {
  const { named } = mounted(() => (
    <>
      <button type="button">Before</button>
      <Toolbar aria-label="Letters">
        {letters()}
        <input aria-label="Size" />
      </Toolbar>
    </>
  ));
  named("A").focus();
  await reaches("ArrowRight", "C");
  await userEvent.tab();
  expect(document.activeElement).toBe(named("Size"));
  await userEvent.tab({ shift: true });
  expect(focused()).toBe("C");
  await userEvent.tab({ shift: true });
  expect(focused()).toBe("Before");
});

test("a focus that lands on a disabled link leaves the tab stop where it was", async () => {
  const [disabled, setDisabled] = createSignal(true);
  const { named, stops } = mounted(() => (
    <Toolbar aria-label="Letters">
      <Toolbar.Toggle>A</Toolbar.Toggle>
      <Toolbar.Toggle component="a" href="#toolbar" disabled={disabled()}>
        Help
      </Toolbar.Toggle>
      <Toolbar.Toggle>C</Toolbar.Toggle>
    </Toolbar>
  ));
  named("A").focus();
  await reaches("ArrowRight", "C");
  named("Help").focus();
  await new Promise((done) => setTimeout(done));
  expect(stops()).toEqual(["C"]);
  setDisabled(false);
  flush();
  await new Promise((done) => setTimeout(done));
  expect(stops()).toEqual(["C"]);
  named("A").focus();
  await reaches("ArrowRight", "Help");
  expect(stops()).toEqual(["Help"]);
});

test("Enter and Space on an item each turn it over once, and the focus stays", async () => {
  const told: (string | null)[] = [];
  const { named } = mounted(() => (
    <Toolbar aria-label="Align">
      <Toolbar.ToggleGroup type="single" onChange={(value) => told.push(value)}>
        <Toolbar.ToggleItem value="left">Left</Toolbar.ToggleItem>
        <Toolbar.ToggleItem value="right">Right</Toolbar.ToggleItem>
      </Toolbar.ToggleGroup>
    </Toolbar>
  ));
  named("Left").focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => pressed(named("Left"))).toBe("true");
  await userEvent.keyboard(" ");
  await expect.poll(() => pressed(named("Left"))).toBe("false");
  expect(told).toEqual(["left", null]);
  expect(focused()).toBe("Left");
});

test("two presses in one task each count from the one before, whoever holds the value", () => {
  const [one, setOne] = createSignal<string | null>(null);
  const [several, setSeveral] = createSignal<string[]>([]);
  const items = () => (
    <>
      <Toolbar.ToggleItem value="a">A</Toolbar.ToggleItem>
      <Toolbar.ToggleItem value="b">B</Toolbar.ToggleItem>
    </>
  );
  const told: unknown[] = [];
  const tellOne: Library.ToolbarToggleGroupSingleProps["onChange"] = (value) => {
    told.push(value);
    setOne(value);
  };
  const tellSeveral: Library.ToolbarToggleGroupMultipleProps["onChange"] = (value) => {
    told.push(value);
    setSeveral(value);
  };
  const single = mounted(() => (
    <Toolbar aria-label="One">
      <Toolbar.ToggleGroup type="single" value={one()} onChange={tellOne}>
        {items()}
      </Toolbar.ToggleGroup>
    </Toolbar>
  ));
  const multiple = mounted(() => (
    <Toolbar aria-label="Several">
      <Toolbar.ToggleGroup type="multiple" value={several()} onChange={tellSeveral}>
        {items()}
      </Toolbar.ToggleGroup>
    </Toolbar>
  ));
  single.named("A").click();
  single.named("A").click();
  flush();
  expect(told.splice(0)).toEqual(["a", null]);
  multiple.named("B").click();
  multiple.named("A").click();
  flush();
  expect(told.splice(0)).toEqual([["b"], ["b", "a"]]);
  expect(pressed(multiple.named("A"))).toBe("true");
});

test("a value the app does not take leaves every item as it was", () => {
  const { named } = mounted(() => (
    <Toolbar aria-label="Align">
      <Toolbar.ToggleGroup type="single" value="left">
        <Toolbar.ToggleItem value="left">Left</Toolbar.ToggleItem>
        <Toolbar.ToggleItem value="right">Right</Toolbar.ToggleItem>
      </Toolbar.ToggleGroup>
    </Toolbar>
  ));
  named("Right").click();
  flush();
  expect([pressed(named("Left")), pressed(named("Right"))]).toEqual(["true", "false"]);
});

test("an uncontrolled group keeps what is on when its type changes, and the next press adds to it", () => {
  const [type, setType] = createSignal<"single" | "multiple">("single");
  const told: unknown[] = [];
  const { named } = mounted(() => (
    <Toolbar aria-label="Letters">
      <Toolbar.ToggleGroup type={type()} onChange={(value: unknown) => told.push(value)}>
        <Toolbar.ToggleItem value="a">A</Toolbar.ToggleItem>
        <Toolbar.ToggleItem value="b">B</Toolbar.ToggleItem>
      </Toolbar.ToggleGroup>
    </Toolbar>
  ));
  const on = () => ["A", "B"].filter((name) => pressed(named(name)) === "true");
  const press = (name: string) => {
    named(name).click();
    flush();
  };
  press("A");
  setType("multiple");
  flush();
  expect(on()).toEqual(["A"]);
  press("B");
  expect(on()).toEqual(["A", "B"]);
  setType("single");
  flush();
  expect(on()).toEqual(["A"]);
  press("B");
  expect(on()).toEqual(["B"]);
  press("B");
  expect(told).toEqual(["a", ["a", "b"], "b", null]);
});

test("in a disabled fieldset the buttons are marked disabled and take no press, and a link works and has the tab stop", async () => {
  const [disabled, setDisabled] = createSignal(true);
  const told: string[] = [];
  const { named, stops } = mounted(() => (
    <fieldset disabled={disabled()}>
      <Toolbar aria-label="Letters">
        <Toolbar.Toggle onClick={() => told.push("A")}>A</Toolbar.Toggle>
        <Toolbar.Toggle component="a" href="#toolbar" onClick={() => told.push("Help")}>
          Help
        </Toolbar.Toggle>
        <Toolbar.ToggleGroup type="single" onChange={() => told.push("C")}>
          <Toolbar.ToggleItem value="c">C</Toolbar.ToggleItem>
        </Toolbar.ToggleGroup>
      </Toolbar>
    </fieldset>
  ));
  const marked = () =>
    ["A", "Help", "C"].filter((name) =>
      ["aria-disabled", "data-disabled"].every((mark) => named(name).hasAttribute(mark)),
    );
  const clicked = (name: string) => {
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    named(name).dispatchEvent(event);
    return event;
  };
  await new Promise((done) => setTimeout(done));
  expect(clicked("Help").defaultPrevented).toBe(false);
  expect(told.splice(0)).toEqual(["Help"]);
  await expect.poll(marked).toEqual(["A", "C"]);
  await expect.poll(stops).toEqual(["Help"]);
  clicked("A");
  clicked("C");
  expect(told).toEqual([]);
  named("Help").focus();
  await reaches("ArrowRight", "Help");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => told.splice(0)).toEqual(["Help"]);

  setDisabled(false);
  await expect.poll(marked).toEqual([]);
  await reaches("ArrowRight", "C");
  clicked("C");
  expect(told).toEqual(["C"]);
});

const asRenderRoot = (children: string) => (
  <Toolbar.Toggle renderRoot={(root) => <button {...root} />}>{children}</Toolbar.Toggle>
);
const PlainButton = (props: JSX.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props} />;
const asComponent = (children: string) => (
  <Toolbar.Toggle component={PlainButton}>{children}</Toolbar.Toggle>
);

test.each([
  ["renderRoot", asRenderRoot],
  ["a function component", asComponent],
])(
  "a button drawn by %s is marked disabled in a disabled fieldset, and the tab stop is on the link",
  async (_, drawn) => {
    const [disabled, setDisabled] = createSignal(true);
    const { named, stops } = mounted(() => (
      <fieldset disabled={disabled()}>
        <Toolbar aria-label="Letters">
          {drawn("A")}
          <Toolbar.Toggle component="a" href="#toolbar">
            Help
          </Toolbar.Toggle>
        </Toolbar>
      </fieldset>
    ));
    const marks = (name: string) =>
      ["aria-disabled", "data-disabled"].map((mark) => named(name).hasAttribute(mark));
    await expect.poll(() => marks("A")).toEqual([true, true]);
    expect(marks("Help")).toEqual([false, false]);
    await expect.poll(stops).toEqual(["Help"]);

    setDisabled(false);
    await expect.poll(() => marks("A")).toEqual([false, false]);
    named("Help").focus();
    await reaches("ArrowLeft", "A");
  },
);

test("an item outside a group throws an error that names both", () => {
  const { host } = mounted(() => (
    <Toolbar aria-label="Align">
      <Errored fallback={(error) => String(error())}>
        <Toolbar.ToggleItem value="left">Left</Toolbar.ToggleItem>
      </Errored>
    </Toolbar>
  ));
  expect(host.textContent).toBe(
    "Error: Toolbar.ToggleItem must be rendered inside Toolbar.ToggleGroup.",
  );
});
