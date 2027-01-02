import { createComponent, type JSX, render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function mounted(children: () => JSX.Element, wrapper: Record<string, unknown> = {}) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.Input.Wrapper, {
        label: "Email",
        description: "Work mail",
        error: "Bad",
        ...wrapper,
        get children() {
          return children();
        },
      }),
    host,
  );
  flush();
  return {
    host,
    label: () => host.querySelector("label"),
    inputs: () => [...host.querySelectorAll("input")],
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function expectWired(host: HTMLElement, input: HTMLInputElement | undefined) {
  const id = input?.id ?? "";
  expect(id, "the input has an id").not.toBe("");
  expect(host.querySelector("label")?.getAttribute("for"), "the label names it").toBe(id);
  expect(input?.getAttribute("aria-describedby"), "its messages describe it").toBe(
    `${id}-error ${id}-description`,
  );
  expect(host.querySelector(`[id="${id}-description"]`), "the description's id").not.toBeNull();
}

test("an Input mounted again under its wrapper claims the field again", () => {
  const [on, setOn] = createSignal(true);
  using field = mounted(() => (
    <Show when={on()}>
      <library.Input />
    </Show>
  ));
  expectWired(field.host, field.inputs()[0]);
  setOn(false);
  flush();
  setOn(true);
  flush();
  expectWired(field.host, field.inputs()[0]);
});

test("an Input that claims after the first render with its own id moves the label and the message ids to it", () => {
  const [ready, setReady] = createSignal(false);
  using field = mounted(() => (
    <Show when={ready()}>
      <library.Input id="email" />
    </Show>
  ));
  setReady(true);
  flush();
  const [input] = field.inputs();
  expect(input?.id).toBe("email");
  expectWired(field.host, input);
});

test("when the Input holding the field unmounts, the other Input alive under the wrapper claims it", () => {
  const [first, setFirst] = createSignal(true);
  using field = mounted(() => (
    <>
      <Show when={first()}>
        <library.Input aria-label="First" />
      </Show>
      <library.Input aria-label="Second" />
    </>
  ));
  expectWired(field.host, field.inputs()[0]);
  expect(field.inputs()[1]?.hasAttribute("aria-describedby")).toBe(false);
  setFirst(false);
  flush();
  expect(field.inputs().length).toBe(1);
  expectWired(field.host, field.inputs()[0]);
});

test("a wrapper whose inputWrapperOrder leaves out the input never creates its children", () => {
  let created = 0;
  function Counted() {
    created += 1;
    return <library.Input />;
  }
  using field = mounted(() => <Counted />, { inputWrapperOrder: ["label", "error"] });
  expect(field.inputs()).toEqual([]);
  expect(created).toBe(0);
});

test("an InputBase that is a div without its own ARIA is named by its label and keeps the look of what it holds apart", () => {
  const { InputBase, Checkbox } = library;
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <InputBase
        component="div"
        withAria={false}
        label="Plan"
        wrapperProps={{ id: "plan" }}
        data-testid="box"
      >
        <Checkbox disabled label="Later" />
        <Checkbox label="Now" />
      </InputBase>
    ),
    host,
  );
  flush();
  const box = host.querySelector<HTMLElement>("[data-testid=box]");
  if (box === null) throw new Error("The box is missing.");
  expect(box.id).toBe("plan");
  expect(getComputedStyle(box).opacity).toBe("1");
  host.querySelector<HTMLElement>("input:enabled")?.focus({ focusVisible: true });
  expect(getComputedStyle(box).outlineStyle).toBe("none");
  dispose();
  host.remove();
});

test("a TextInput in a section of a PillsInput keeps its own label, and the field of the PillsInput takes the other", () => {
  using field = mounted(() => (
    <library.PillsInput
      label="Tastes"
      leftSection={<library.TextInput label="Search" />}
      aria-labelleDby="outer"
    >
      <library.PillsInput.Field />
    </library.PillsInput>
  ));
  const inputOf = (label: string) =>
    [...field.host.querySelectorAll("label")].find((each) => each.textContent === label)?.control;

  expect(inputOf("Search")?.closest(".osechi-TextInput-root")).not.toBeNull();
  expect(inputOf("Tastes")?.classList).toContain("osechi-PillsInputField-root");
  expect(field.host.querySelectorAll("[data-field-box]")).toHaveLength(1);
  expect(field.host.querySelector("[data-field-box]")?.getAttribute("aria-labelledby")).toBe(
    "outer",
  );
});

test("the classes that a TextInput gives its input are not on an Input in its section", () => {
  const { Input, TextInput } = library;
  using field = mounted(() => (
    <TextInput
      aria-label="Price"
      classes={{ input: "own-input" }}
      rightSection={<Input aria-label="Currency" />}
    />
  ));
  const named = (name: string) => field.host.querySelector(`[aria-label="${name}"]`);
  expect(named("Price")?.classList.contains("own-input")).toBe(true);
  expect(named("Currency")?.classList.contains("own-input")).toBe(false);
});
