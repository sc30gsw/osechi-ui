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

test.for(["before it waits", "just before it ends"] as const)(
  "a button whose action loads something else again %s shows pending and then done at once, while that still loads",
  async (when) => {
    const server = Promise.withResolvers<void>();
    const loads = [Promise.withResolvers<string>(), Promise.withResolvers<string>()];
    const [version, setVersion] = createSignal(0);
    const reload = () => setVersion(1);
    const List = () => {
      const items = createMemo(() => loads[version()].promise);
      return <p data-testid="list">{items()}</p>;
    };
    using page = shown(() => (
      <>
        <HoldConfirm
          data-testid="button"
          hint="Hold to delete"
          holdDuration={100}
          onConfirm={async () => {
            if (when === "before it waits") reload();
            await server.promise;
            if (when === "just before it ends") reload();
          }}
        >
          Delete
        </HoldConfirm>
        <Loading fallback="Loading">
          <List />
        </Loading>
      </>
    ));
    const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
    loads[0].resolve("the first list");
    await pass(0);
    const button = page.get("button");
    button.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, pointerType: "mouse" }),
    );
    await pass(100);
    expect(button.dataset.status, "once it has run").toBe("pending");
    server.resolve();
    await pass(0);
    expect(page.get("list").textContent, "still loads").toBe("the first list");
    expect(button.dataset.status, "once its promise has landed").toBe("done");
    loads[1].resolve("the second list");
    await pass(0);
    expect(page.get("list").textContent).toBe("the second list");
  },
);
