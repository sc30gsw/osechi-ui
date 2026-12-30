import { render } from "@solidjs/web";
import { createRoot, createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createDelayedHover } = (await import("#/dist/index.js")) as typeof Library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

test("a focused target whose delays leave the page with it calls nothing and reports no error, then or later", () => {
  const called: string[] = [];
  const errors: string[] = [];
  const kept: Library.DelayedHoverHandlers[] = [];
  const [menu, setMenu] = createSignal<{ delay: number } | undefined>({ delay: 0 });

  function Target(props: { delay: number }) {
    const hover = createDelayedHover({
      open: () => called.push("open"),
      close: () => called.push("close"),
      openDelay: () => props.delay,
      closeDelay: () => props.delay,
    });
    kept.push(hover);
    return (
      <button type="button" onFocus={hover.openDropdown} onBlur={hover.closeDropdown}>
        Menu
      </button>
    );
  }

  const failed = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.message);
  };
  window.addEventListener("error", failed);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => <Show when={menu()}>{(shown) => <Target delay={shown().delay} />}</Show>,
    host,
  );
  try {
    flush();
    host.querySelector("button")?.focus();
    expect(called.splice(0), "while it is on the page").toEqual(["open"]);

    setMenu(undefined);
    flush();
    expect(host.querySelector("button"), "the target").toBeNull();
    for (const { openDropdown, closeDropdown } of kept) {
      expect(openDropdown, "a later open").not.toThrow();
      expect(closeDropdown, "a later close").not.toThrow();
    }
    expect(called, "once it is gone").toEqual([]);
    expect(errors, "the page's errors").toEqual([]);
  } finally {
    dispose();
    host.remove();
    window.removeEventListener("error", failed);
  }
});

test("a delay that throws still drops the call that waits", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
  const called: string[] = [];
  const { hover, dispose } = createRoot((dispose) => ({
    dispose,
    hover: createDelayedHover({
      open: () => called.push("open"),
      close: () => called.push("close"),
      openDelay: 100,
      closeDelay: () => {
        throw new Error("no delay");
      },
    }),
  }));
  onTestFinished(dispose);
  hover.openDropdown();
  expect(hover.closeDropdown).toThrow("no delay");
  vi.advanceTimersByTime(100);
  expect(called).toEqual([]);
});
