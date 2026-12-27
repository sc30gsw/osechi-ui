import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function colourOf(token: string): string {
  const probe = document.createElement("div");
  probe.style.color = `var(${token})`;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

const error = () => [colourOf("--osechi-color-error"), "2px"];
const success = () => [colourOf("--osechi-color-teal-8"), "1px"];

const looks: readonly {
  readonly given: string;
  readonly props: Library.InputProps;
  readonly valid: () => readonly string[];
}[] = [
  {
    given: "default",
    props: {},
    valid: () => [colourOf("--osechi-color-border"), "1px"],
  },
  { given: "default with a success", props: { success: true }, valid: success },
  {
    given: "filled",
    props: { variant: "filled" },
    valid: () => ["rgba(0, 0, 0, 0)", "1px"],
  },
  { given: "filled with a success", props: { variant: "filled", success: true }, valid: success },
];

test.for(looks)(
  "an Input ($given) whose value the browser finds invalid has the error border, and its own border again once the value is valid",
  async ({ props, valid }) => {
    const host = document.createElement("div");
    const next = document.createElement("input");
    document.body.append(host, next);
    const dispose = render(
      () => createComponent(library.Input, { "aria-label": "Email", type: "email", ...props }),
      host,
    );
    flush();
    const field = host.querySelector("input") as HTMLInputElement;
    const border = () => {
      const { borderTopColor, borderTopWidth } = getComputedStyle(field);
      return [borderTopColor, borderTopWidth];
    };

    const leave = async () => {
      await userEvent.tab();
      expect(document.activeElement, "the focus after Tab").toBe(next);
    };

    expect(border()).toEqual(valid());
    await userEvent.fill(field, "not an address");
    await leave();
    expect(field.matches(":user-invalid")).toBe(true);
    expect(border()).toEqual(error());
    await userEvent.fill(field, "someone@example.com");
    await leave();
    expect(border()).toEqual(valid());

    dispose();
    host.remove();
    next.remove();
  },
);

test.for(
  (["default", "filled"] as const).flatMap((variant) =>
    (["text", "date", "datetime-local", "month", "time"] as const).map(
      (type) => [variant, type] as const,
    ),
  ),
)(
  "a %s Input of type %s that the keyboard focuses has the border of the primary colour, and its own border again once the focus leaves",
  async ([variant, type]) => {
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => createComponent(library.Input, { "aria-label": "Name", type, variant }),
      host,
    );
    flush();
    const field = host.querySelector("input") as HTMLInputElement;
    const border = () => getComputedStyle(field).borderTopColor;
    const atRest = border();

    field.focus();
    expect(field.matches(":focus")).toBe(true);
    expect(border()).toBe(colourOf("--osechi-color-primary-6"));
    field.blur();
    expect(border()).toBe(atRest);

    dispose();
    host.remove();
  },
);
