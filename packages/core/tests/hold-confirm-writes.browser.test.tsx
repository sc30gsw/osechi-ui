import { createMemo, createSignal, Loading } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import { shown } from "#/tests/popover-pages.tsx";

const { HoldConfirm } = await builtLibraries<LibraryExports>();

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
  expect(gate.finishDescribed()).toEqual([]);
});

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

const confirmations = {
  "a hold": async (button: HTMLElement) => {
    button.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, pointerType: "mouse" }),
    );
    await pass(100);
  },
  "a second press": async (button: HTMLElement) => {
    button.click();
    await pass(600);
    button.click();
    await pass(0);
  },
};

function pageThatLoadsAgain(
  onConfirm: (reload: () => void) => Promise<void>,
  buttonReadsTheList = false,
) {
  const load = Promise.withResolvers<string>();
  const [version, setVersion] = createSignal(0);
  const ButtonAndList = () => {
    const items = createMemo(() => (version() === 0 ? "the first list" : load.promise));
    return (
      <>
        <HoldConfirm
          data-testid="button"
          disabled={buttonReadsTheList && items() === ""}
          hint="Hold to delete"
          holdDuration={100}
          onConfirm={() => onConfirm(() => setVersion(1))}
          onError={() => undefined}
        >
          Delete
        </HoldConfirm>
        <p data-testid="list">{items()}</p>
      </>
    );
  };
  const page = shown(() => (
    <Loading fallback="Loading">
      <ButtonAndList />
    </Loading>
  ));
  return { page, loaded: () => load.resolve("the second list") };
}

const messageOf = (button: HTMLElement) =>
  button.querySelector("[data-shown]")?.getAttribute("data-message");

test.for([
  ["a hold", "before it waits"],
  ["a hold", "just before it ends"],
  ["a second press", "before it waits"],
  ["a second press", "just before it ends"],
] as const)(
  "after %s, an action that loads something else again %s shows pending and then done at once, while that still loads",
  async ([confirmation, when]) => {
    const server = Promise.withResolvers<void>();
    const { page, loaded } = pageThatLoadsAgain(async (reload) => {
      if (when === "before it waits") reload();
      await server.promise;
      if (when === "just before it ends") reload();
    });
    using _ = page;
    await pass(0);
    const button = page.get("button");
    await confirmations[confirmation](button);
    expect(messageOf(button)).toBe("pending");
    server.resolve();
    await pass(0);
    expect(page.get("list").textContent, "still loads").toBe("the first list");
    expect(messageOf(button)).toBe("done");
    loaded();
    await pass(0);
    expect(page.get("list").textContent).toBe("the second list");
  },
);

test.for([
  ["loads", false],
  ["loads and the button reads it", true],
] as const)(
  "when an action fails while something else still %s, one short press does not run it again",
  async ([, buttonReadsTheList]) => {
    const run = vi.fn<() => void>();
    const { page } = pageThatLoadsAgain(async (reload) => {
      run();
      reload();
      throw new Error("refused");
    }, buttonReadsTheList);
    using _ = page;
    await pass(0);
    const button = page.get("button");
    await confirmations["a second press"](button);
    await pass(600);
    button.click();
    await pass(0);
    expect(run).toHaveBeenCalledOnce();
  },
);
