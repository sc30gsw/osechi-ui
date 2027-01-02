import { createSignal } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { TableOfContents } = library;

const gate = openSolidDiagnosticsGate();
afterEach(() => expect(gate.rotateDescribed()).toEqual([]));

test("reinitializeRef can write the function it is given to a signal", () => {
  const [readAgain, setReadAgain] = createSignal<() => void>();
  using _page = shown(() => (
    <TableOfContents reinitializeRef={(reinitialize) => setReadAgain(() => reinitialize)} />
  ));

  expect(readAgain()).toBeTypeOf("function");
});

test("getControlProps hears which heading is active and hears again as another one is", async () => {
  const [scroller, setScroller] = createSignal<HTMLElement | null>(null, { ownedWrite: true });
  using page = shown(() => (
    <>
      <div ref={setScroller} data-testid="scroller" style={{ height: "200px", overflow: "auto" }}>
        <h2>Tea</h2>
        <div style={{ height: "600px" }} />
        <h2>Rice</h2>
        <div style={{ height: "600px" }} />
      </div>
      <TableOfContents
        data-testid="contents"
        scrollSpyOptions={{
          selector: "[data-testid=scroller] h2",
          scrollHost: scroller,
        }}
        getControlProps={({ active, data }) => ({
          children: `${data.value}${active ? " is here" : ""}`,
        })}
      />
    </>
  ));
  const names = () =>
    [...page.get("contents").querySelectorAll("button")].map((control) => control.textContent);
  await expect.poll(names).toEqual(["Tea is here", "Rice"]);
  page.get("scroller").scrollTop = 600;
  await expect.poll(names).toEqual(["Tea", "Rice is here"]);
});
