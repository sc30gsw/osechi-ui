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

test("an Input with a success whose value the browser finds invalid has the error border, and the success border again once the value is valid", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => createComponent(library.Input, { "aria-label": "Email", type: "email", success: true }),
    host,
  );
  flush();
  const field = host.querySelector("input") as HTMLInputElement;
  const border = () => {
    const { borderTopColor, borderTopWidth } = getComputedStyle(field);
    return [borderTopColor, borderTopWidth];
  };
  const succeeded = [colourOf("--osechi-color-teal-8"), "1px"];

  expect(border()).toEqual(succeeded);
  await userEvent.fill(field, "not an address");
  await userEvent.tab();
  expect(field.matches(":user-invalid")).toBe(true);
  expect(border()).toEqual([colourOf("--osechi-color-error"), "2px"]);
  await userEvent.fill(field, "someone@example.com");
  await userEvent.tab();
  expect(border()).toEqual(succeeded);

  dispose();
  host.remove();
});
