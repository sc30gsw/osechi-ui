import { createComponent, type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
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

function mounted(element: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(element, host);
  flush();
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test("a bare Input at the top of a render follows a section that comes and goes, its clear button with it", () => {
  const [shown, setShown] = createSignal(false);
  using field = mounted(() =>
    createComponent(library.Input, {
      "aria-label": "Search",
      size: "lg",
      get rightSection() {
        return shown()
          ? createComponent(library.Input.ClearButton, { "aria-label": "Clear" })
          : null;
      },
    }),
  );
  const input = () => field.host.querySelector("input");
  const button = () => field.host.querySelector("button");

  expect(field.host.querySelectorAll("button").length, "no button at first").toBe(0);
  expect(input()?.hasAttribute("data-with-right-section")).toBe(false);
  for (const on of [true, false, true]) {
    setShown(on);
    flush();
    expect(field.host.querySelectorAll("button").length, `the button is there: ${on}`).toBe(
      on ? 1 : 0,
    );
    expect(input()?.hasAttribute("data-with-right-section"), `the section mark: ${on}`).toBe(on);
  }
  expect(button()?.getAttribute("data-size"), "the Input's size").toBe("lg");
});

test("an unstyled Input.ClearButton in an Input's section still takes the pointer", () => {
  using field = mounted(() =>
    createComponent(library.Input, {
      "aria-label": "Search",
      get rightSection() {
        return createComponent(library.Input.ClearButton, {
          "aria-label": "Clear",
          unstyled: true,
        });
      },
    }),
  );
  const button = field.host.querySelector("button");
  if (button === null) throw new Error("the clear button did not render");
  const box = button.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);

  expect(getComputedStyle(button).pointerEvents, "its pointer events").toBe("all");
  expect(hit === button || button.contains(hit), "the button is hit").toBe(true);
});

test("the block of withBlockChildren stays while its content changes, and the focus in it too", () => {
  const [added, setAdded] = createSignal(0);
  using page = mounted(() => (
    <library.Input.Wrapper label="Guests" withBlockChildren>
      <button type="button">Add</button>
      {added() > 0 ? `${added()} added` : null}
    </library.Input.Wrapper>
  ));
  const button = page.host.querySelector("button");
  const block = button?.parentElement;
  button?.focus();
  setAdded(1);
  flush();
  expect(block?.textContent).toBe("Add1 added");
  expect(button?.parentElement, "the block").toBe(block);
  expect(document.activeElement, "the focus").toBe(button);
});

test("the bottom section of a multiline field that is no Textarea takes a press", () => {
  using page = mounted(() => (
    <library.InputBase component="textarea" multiline aria-label="Notes" bottomSection="Send" />
  ));
  const section = page.host.querySelector(".osechi-InputBase-bottomSection");
  expect(section && getComputedStyle(section).pointerEvents).toBe("auto");
});
