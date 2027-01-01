import { createMemo, createSignal, Loading } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import { shown } from "#/tests/popover-pages.tsx";

const { SlideConfirm } = await builtLibraries<LibraryExports>();

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
  expect(gate.finishDescribed()).toEqual([]);
});

const label = "Slide to pay";
const hint = "Press again to pay";

const ways = ["a slide", "a second press"] as const;

test.for(ways)(
  "after %s whose action loads something else again the button fails, and shows its label and its handle at the start, while that still loads",
  async (way) => {
    const loads = [Promise.withResolvers<string>(), Promise.withResolvers<string>()];
    const [version, setVersion] = createSignal(0);
    const List = () => {
      const items = createMemo(() => loads[version()].promise);
      return <p data-testid="list">{items()}</p>;
    };
    using page = shown(() => (
      <>
        <SlideConfirm
          data-testid="button"
          label={label}
          hint={hint}
          onConfirm={() => {
            setVersion(1);
            return Promise.reject(new Error("refused"));
          }}
          onError={() => undefined}
        />
        <Loading fallback="Loading">
          <List />
        </Loading>
      </>
    ));
    const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
    loads[0].resolve("the first list");
    await pass(0);
    const button = page.get("button");
    const partOf = (name: string) => {
      const part = button.querySelector<HTMLElement>(`.osechi-SlideConfirm-${name}`);
      if (part === null) throw new Error(`the button renders no ${name}.`);
      return part;
    };
    const end = partOf("rail").offsetWidth;
    const pointer = (type: string, clientX = 0) =>
      partOf("handle").dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX, isPrimary: true, pointerId: 1 }),
      );
    if (way === "a slide") {
      pointer("pointerdown");
      pointer("pointermove", end);
      pointer("pointerup", end);
      button.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    } else {
      button.click();
      await pass(600);
      button.click();
    }
    await pass(0);
    expect(page.get("list").textContent, "still loads").toBe("the first list");
    expect({
      status: button.dataset.status,
      text: button.querySelector("[data-shown]")?.textContent,
      place: partOf("track").style.getPropertyValue("--slide-confirm-progress"),
    }).toEqual({ status: "failed", text: label, place: "0" });
    loads[1].resolve("the second list");
    await pass(0);
    expect(page.get("list").textContent).toBe("the second list");
  },
);
