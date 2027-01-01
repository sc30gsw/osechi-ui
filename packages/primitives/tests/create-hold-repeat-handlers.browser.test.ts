import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createHoldRepeatHandlers, type HoldRepeatHandlersOptions } from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { button, engineWait, pointer } from "#/tests/support/dom.ts";

function counting(id: string, options: HoldRepeatHandlersOptions) {
  const element = button(id);
  const counted = { runs: 0, stops: 0 };
  const { ref } = mount(() =>
    createHoldRepeatHandlers(
      () => {
        counted.runs += 1;
      },
      {
        delay: 20,
        interval: 5,
        ...options,
        onStop: () => {
          counted.stops += 1;
        },
      },
    ),
  );
  ref(element);
  flush();
  return { element, counted };
}

test("a real mouse button held on the element repeats until it goes up, once with pointer and with mouse", async () => {
  const listed = [undefined, ["mouse"], ["mouse", "touch"]] as const;
  for (const [at, events] of listed.entries()) {
    const { element, counted } = counting(`more-${at}`, { events });
    await userEvent.pointer([{ target: element, keys: "[MouseLeft>]" }]);
    await expect.poll(() => counted.runs, engineWait).toBeGreaterThan(3);
    await userEvent.pointer([{ target: element, keys: "[/MouseLeft]" }]);
    await expect.poll(() => counted.stops, engineWait).toBe(1);
  }
});

test("a press holds back the browser's default, and one on a disabled element leaves it", () => {
  const { element, counted } = counting("more", {});
  expect(pointer("pointerdown", element).defaultPrevented).toBe(true);
  pointer("pointerup", element);
  const { runs } = counted;
  element.disabled = true;
  expect(pointer("pointerdown", element).defaultPrevented).toBe(false);
  expect(counted.runs).toBe(runs);
});

test("a real key held on the focused element repeats until it goes up, and Tab still leaves the element", async () => {
  const { element, counted } = counting("more", { events: ["keyboard"] });
  const next = button("next");
  element.focus();
  await userEvent.keyboard("{ArrowUp>}");
  await expect.poll(() => counted.runs, engineWait).toBeGreaterThan(3);
  await userEvent.keyboard("{/ArrowUp}");
  await expect.poll(() => counted.stops, engineWait).toBe(1);
  const { runs } = counted;
  next.focus();
  element.focus();
  await userEvent.keyboard("{Tab}");
  expect([counted.runs, document.activeElement === element]).toEqual([runs, false]);
});
