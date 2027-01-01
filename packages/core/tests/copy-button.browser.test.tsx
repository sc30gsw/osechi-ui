import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { library, shown } from "#/tests/popover-pages.tsx";

const { CopyButton } = library;

const written: string[] = [];

beforeEach(() => {
  written.length = 0;
  vi.useFakeTimers();
  vi.spyOn(navigator.clipboard, "writeText").mockImplementation(async (text) => {
    written.push(text);
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const settled = async (milliseconds = 0) => {
  await vi.advanceTimersByTimeAsync(milliseconds);
  flush();
};

test.each([
  [undefined, 1000],
  [300, 300],
])(
  "a CopyButton with timeout={%s} writes its value and tells that it did for %i milliseconds",
  async (timeout, lasts) => {
    const [value, setValue] = createSignal("tea");
    using page = shown(() => (
      <CopyButton value={value()} timeout={timeout}>
        {({ copied, copy }) => (
          <button type="button" data-testid="copy" onClick={copy}>
            {copied() ? "Copied" : "Copy"}
          </button>
        )}
      </CopyButton>
    ));
    const button = page.get("copy");
    setValue("rice");
    flush();
    button.click();
    await settled();
    expect([written, button.textContent]).toEqual([["rice"], "Copied"]);
    await settled(lasts - 1);
    expect(button.textContent).toBe("Copied");
    await settled(1);
    expect(button.textContent).toBe("Copy");
  },
);

test("copy of a CopyButton that left the page writes nothing", async () => {
  const [onPage, setOnPage] = createSignal(true);
  let kept = () => {};
  using _ = shown(() => (
    <Show when={onPage()}>
      <CopyButton value="tea">
        {(payload) => {
          kept = () => payload.copy();
          return <span>Tea</span>;
        }}
      </CopyButton>
    </Show>
  ));
  setOnPage(false);
  flush();
  kept();
  await settled();
  expect(written).toEqual([]);
});
