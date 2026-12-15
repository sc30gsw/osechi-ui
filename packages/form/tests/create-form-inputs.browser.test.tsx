import { flush } from "solid-js";
import { render, type JSX } from "@solidjs/web";
import { afterEach, describe, expect, test } from "vite-plus/test";
import { isEmail } from "#/src/index.ts";
import { mountForm } from "#/tests/support/harness.ts";

const hosts: (() => void)[] = [];

afterEach(() => {
  for (const dispose of hosts.splice(0)) dispose();
});

function renderInto(view: () => JSX.Element): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  hosts.push(() => {
    dispose();
    host.remove();
  });
  return host;
}

function typeInto(element: HTMLInputElement, text: string): void {
  element.value = text;
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

function elementOf<Kind extends Element>(host: HTMLElement, selector: string): Kind {
  const element = host.querySelector<Kind>(selector);
  if (element === null) throw new Error(`${selector} was not rendered`);
  return element;
}

describe("isValid", () => {
  test("a button disabled while the form or a field is invalid enables once the input is fixed", () => {
    const form = mountForm({
      initialValues: { email: "" },
      validate: { email: isEmail("Invalid email") },
    });
    const host = renderInto(() => (
      <>
        <input {...form.getInputProps("email")} aria-label="email" />
        <button id="form" type="button" disabled={!form.isValid()}>
          Send
        </button>
        <button id="field" type="button" disabled={!form.isValid("email")}>
          Check
        </button>
      </>
    ));
    const input = elementOf<HTMLInputElement>(host, "input");
    const buttons = () =>
      [elementOf<HTMLButtonElement>(host, "#form"), elementOf<HTMLButtonElement>(host, "#field")]
        .map((button) => button.disabled);
    expect(buttons()).toStrictEqual([true, true]);

    typeInto(input, "user@example.com");
    flush();
    expect(buttons()).toStrictEqual([false, false]);

    typeInto(input, "user");
    flush();
    expect(buttons()).toStrictEqual([true, true]);
  });
});
