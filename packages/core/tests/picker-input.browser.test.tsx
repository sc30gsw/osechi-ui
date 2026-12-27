import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const {
  createDatePickerInput,
  DatePickerInput,
  MonthPickerInput,
  QuarterPickerInput,
  WeekPickerInput,
  YearPickerInput,
} = await builtLibraries<LibraryExports>();

function found<T>(thing: T | null | undefined): T {
  if (thing === null || thing === undefined) throw new Error("the page does not hold it");
  return thing;
}

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  flush();
  const input = () => found(host.querySelector<HTMLButtonElement>("[data-dates-input]"));
  const dropdown = () => document.querySelector<HTMLElement>('[role="dialog"]:not([hidden])');
  const button = (name: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
      (each) => (each.getAttribute("aria-label") ?? each.textContent) === name,
    );
  return {
    host,
    input,
    dropdown,
    button,
    sent: () => host.querySelector<HTMLInputElement>('input[type="hidden"]')?.value,
    open: async () => {
      await userEvent.click(input());
      await expect.poll(dropdown).not.toBeNull();
    },
    pick: async (name: string) => {
      await userEvent.click(found(button(name)));
    },
    closed: () => expect.poll(dropdown).toBeNull(),
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test("a press opens the days of the value's month, and a picked day closes them, is told and is shown", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DatePickerInput
      label="Visit"
      name="visit"
      placeholder="Pick a day"
      defaultValue="2026-03-14"
      onChange={(day) => told.push(day)}
    />
  ));
  expect(shown.input().textContent).toBe("March 14, 2026");
  expect(shown.input().getAttribute("aria-expanded")).toBe("false");
  await shown.open();
  expect(shown.input().getAttribute("aria-expanded")).toBe("true");
  await shown.pick("20 March 2026");
  await shown.closed();
  expect(told).toEqual(["2026-03-20"]);
  expect(shown.input().textContent).toBe("March 20, 2026");
  expect(shown.sent()).toBe("2026-03-20");
});

test("a range stays open until it has both ends, and a close before that empties it", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DatePickerInput
      type="range"
      defaultDate="2026-03-01"
      placeholder="Pick the days"
      onChange={(range) => told.push(range)}
    />
  ));
  await shown.open();
  await shown.pick("10 March 2026");
  expect(shown.dropdown()).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await shown.closed();
  expect(shown.input().textContent).toBe("Pick the days");
  await shown.open();
  await shown.pick("10 March 2026");
  await shown.pick("12 March 2026");
  await shown.closed();
  expect(told).toEqual([
    ["2026-03-10", null],
    [null, null],
    ["2026-03-10", null],
    ["2026-03-10", "2026-03-12"],
  ]);
  expect(shown.input().textContent).toBe("March 10, 2026 – March 12, 2026");
});

test("a modal takes the picked days only when its button is pressed, and a close drops them", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DatePickerInput
      dropdownType="modal"
      type="multiple"
      label="Days"
      defaultDate="2026-03-01"
      onChange={(days) => told.push(days)}
    />
  ));
  await shown.open();
  await shown.pick("12 March 2026");
  await userEvent.keyboard("{Escape}");
  await shown.closed();
  expect(told).toEqual([]);
  await shown.open();
  await shown.pick("12 March 2026");
  await shown.pick("10 March 2026");
  await shown.pick("Save");
  await shown.closed();
  expect(told).toEqual([["2026-03-10", "2026-03-12"]]);
});

test("the clear button empties the input without opening it", async () => {
  using shown = mounted(() => (
    <DatePickerInput
      clearable
      clearButtonProps={{ "aria-label": "Clear" }}
      defaultValue="2026-03-14"
      placeholder="Pick a day"
    />
  ));
  await userEvent.click(found(shown.host.querySelector('[aria-label="Clear"]')));
  expect(shown.input().textContent).toBe("Pick a day");
  expect(shown.dropdown()).toBeNull();
  expect(shown.host.querySelector('[aria-label="Clear"]')).toBeNull();
});

test("a key that picks gives focus back to the input, and a disabled input opens nothing", async () => {
  const [disabled, setDisabled] = createSignal(false);
  using shown = mounted(() => <DatePickerInput defaultValue="2026-03-14" disabled={disabled()} />);
  shown.input().focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => shown.dropdown()?.contains(document.activeElement)).toBe(true);
  await userEvent.keyboard("{ArrowRight}{Enter}");
  await shown.closed();
  expect(shown.input().textContent).toBe("March 15, 2026");
  expect(document.activeElement).toBe(shown.input());
  setDisabled(true);
  flush();
  shown.input().click();
  flush();
  expect(shown.dropdown()).toBeNull();
});

test("a controller opens and closes the dropdown on the page of the value", async () => {
  const controller = createDatePickerInput({ defaultDate: "2020-01-01" });
  using shown = mounted(() => (
    <DatePickerInput controller={controller} defaultValue="2026-03-14" />
  ));
  controller.openDropdown();
  flush();
  await expect.poll(shown.dropdown).not.toBeNull();
  expect(controller.getDate()).toBe("2026-03-14");
  controller.nextMonth();
  controller.closeDropdown();
  flush();
  await shown.closed();
  controller.openDropdown();
  flush();
  expect(controller.getDate()).toBe("2026-03-14");
});

test("each input opens the periods that it picks, and shows the picked one in its own words", async () => {
  using shown = mounted(() => (
    <>
      <WeekPickerInput defaultValue="2026-03-11" />
      <MonthPickerInput defaultValue="2026-03-11" />
      <QuarterPickerInput defaultValue="2026-03-11" />
      <YearPickerInput defaultValue="2026-03-11" />
    </>
  ));
  const inputs = [...shown.host.querySelectorAll<HTMLButtonElement>("[data-dates-input]")];
  const texts = () => inputs.map((each) => each.textContent);
  expect(texts()).toEqual(["Mar 9, 2026 – Mar 15, 2026", "March 2026", "Q1 2026", "2026"]);
  const presses = ["18 March 2026", "Apr", "Q3", "2028"];
  for (const [at, press] of presses.entries()) {
    await userEvent.click(inputs[at]);
    await expect.poll(shown.dropdown).not.toBeNull();
    await shown.pick(press);
    await shown.closed();
  }
  expect(texts()).toEqual(["Mar 16, 2026 – Mar 22, 2026", "April 2026", "Q3 2026", "2028"]);
});
