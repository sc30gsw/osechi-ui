import { createComponent, type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { portalHost } from "#/tests/portal-host.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = (await import("#/dist/index.js")) as typeof Library;
const created = createComponent as (component: unknown, props: object) => JSX.Element;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function mounted(ui: () => JSX.Element) {
  const host = portalHost();
  const dispose = render(ui, host);
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const closeIn = (host: HTMLElement) =>
  host.querySelector<HTMLElement>(".osechi-CloseButton-root") as HTMLElement;

test("a CloseButton in a disabled fieldset is disabled by the browser alone, with no attribute of its own", async () => {
  using page = mounted(() => (
    <fieldset disabled>{created(library.CloseButton, { "aria-label": "Close" })}</fieldset>
  ));
  await Promise.resolve();
  flush();
  const close = closeIn(page.host);

  expect(close.matches(":disabled")).toBe(true);
  expect(
    ["disabled", "aria-disabled", "data-disabled"].filter((name) => close.hasAttribute(name)),
  ).toEqual([]);
});

test("a click whose default an ancestor already prevented still reaches a CloseButton's onClick", () => {
  let clicks = 0;
  using page = mounted(() =>
    created(library.CloseButton, { "aria-label": "Close", onClick: () => (clicks += 1) }),
  );
  page.host.addEventListener("click", (event) => event.preventDefault());

  closeIn(page.host).click();

  expect(clicks).toBe(1);
});

test("a CloseButton with no type in a form submits nothing, and one given type=submit submits once", () => {
  const [type, setType] = createSignal<"submit" | undefined>(undefined);
  let submits = 0;
  using page = mounted(() => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submits += 1;
      }}
    >
      {created(library.CloseButton, {
        "aria-label": "Close",
        get type() {
          return type();
        },
      })}
    </form>
  ));

  closeIn(page.host).click();
  expect(submits).toBe(0);
  setType("submit");
  flush();
  closeIn(page.host).click();
  expect(submits).toBe(1);
});

test("a button that a CloseButton's renderRoot returns submits no form, and one with its own type after the spread keeps it", () => {
  let submits = 0;
  using page = mounted(() => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submits += 1;
      }}
    >
      {created(library.CloseButton, {
        "aria-label": "Default",
        renderRoot: (root: object) => <button {...root} />,
      })}
      {created(library.CloseButton, {
        "aria-label": "Own",
        renderRoot: (root: object) => <button {...root} type="submit" />,
      })}
    </form>
  ));
  const [own, submitting] = page.host.querySelectorAll("button");

  own?.click();
  expect(submits).toBe(0);
  submitting?.click();
  expect(submits).toBe(1);
});

test("a CloseButton gives renderRoot no type when its component is not a button, and gives a function component none", () => {
  const reset = (root: object) => <button type="reset" {...root} />;
  using page = mounted(() => [
    created(library.CloseButton, { component: "a", renderRoot: reset, "aria-label": "One" }),
    created(library.CloseButton, { component: reset, "aria-label": "Two" }),
  ]);

  expect(
    [...page.host.querySelectorAll("button")].map((button) => button.getAttribute("type")),
  ).toEqual(["reset", "reset"]);
});

test("a disabled Modal.CloseButton calls no onClick and closes nothing, and an enabled one does both once", () => {
  const [disabled, setDisabled] = createSignal(true);
  const heard: string[] = [];
  using page = mounted(() =>
    created(library.Modal, {
      opened: true,
      label: "Dialog",
      onClose: () => heard.push("onClose"),
      get closeButtonProps() {
        return { disabled: disabled(), onClick: () => heard.push("onClick") };
      },
      children: "Body",
    }),
  );

  closeIn(page.host).click();
  expect(heard).toEqual([]);
  setDisabled(false);
  flush();
  closeIn(page.host).click();
  expect(heard).toEqual(["onClick", "onClose"]);
});

test("a disabled Input.ClearButton calls no onClick, and an enabled one calls it once", () => {
  const [disabled, setDisabled] = createSignal(true);
  let clears = 0;
  using page = mounted(() =>
    created(library.Input.ClearButton, {
      "aria-label": "Clear",
      onClick: () => (clears += 1),
      get disabled() {
        return disabled();
      },
    }),
  );

  closeIn(page.host).click();
  expect(clears).toBe(0);
  setDisabled(false);
  flush();
  closeIn(page.host).click();
  expect(clears).toBe(1);
});
