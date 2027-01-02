import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../../tests/support/built-libraries.ts";
import { type Cases, holding } from "#/tests/shown-value-case.ts";

const { DatePicker } = await builtLibraries<LibraryExports>();

declare module "#/tests/shown-value-case.ts" {
  interface CasesInTheirOwnFiles {
    readonly DatePicker: (typeof datePickerShownValue)["DatePicker"];
  }
}

const dayNamed = (day: string) => `button[aria-label="${day} April 2026"]`;
const pressedDays = (target: HTMLElement) =>
  [...target.querySelectorAll('[aria-pressed="true"]')].map(({ textContent }) => textContent);
const pickDay = (target: HTMLElement, round: number) =>
  userEvent.click(target.querySelector(dayNamed(String(9 + round))) as HTMLElement);
const turnThePage = (target: HTMLElement) =>
  userEvent.click(target.querySelector('[aria-label="Next month"]') as HTMLElement);

export const datePickerShownValue = {
  DatePicker: {
    "one day": {
      view: holding<string | null>(null, ({ given, changed }) => (
        <DatePicker
          data-testid="target"
          defaultDate="2026-04-01"
          value={given()}
          onChange={changed}
        />
      )),
      act: pickDay,
      state: pressedDays,
      last: ["13"],
    },
    "the page": {
      view: holding("2026-04-01", ({ given, changed }) => (
        <DatePicker
          data-testid="target"
          date={given()}
          defaultDate="2026-04-01"
          nextLabel="Next month"
          onDateChange={changed}
        />
      )),
      act: turnThePage,
      state: (target) => target.textContent,
    },
    "the page, when the load starts as it turns": {
      view: holding("2026-04-01", ({ given, changed }) => (
        <DatePicker
          data-testid="target"
          date={given()}
          defaultDate="2026-04-01"
          nextLabel="Next month"
          onNextMonth={changed}
        />
      )),
      act: turnThePage,
      state: (target) => target.textContent,
    },
    "the month pressed in the list of months": {
      view: holding("2026-04-01", ({ given, changed }) => (
        <DatePicker
          data-testid="target"
          date={given()}
          defaultDate="2026-04-01"
          defaultLevel="year"
          onDateChange={changed}
        />
      )),
      act: (target, round) =>
        userEvent.click(
          round % 2 === 1
            ? (target.querySelectorAll("table button")[round + 3] as HTMLElement)
            : (target.querySelector("[data-level-control]") as HTMLElement),
        ),
      state: (target) => target.textContent,
    },
    "the day of a preset": {
      view: holding("2026-04-01", ({ given, changed }) => (
        <DatePicker
          data-testid="target"
          date={given()}
          defaultDate="2026-04-01"
          presets={[5, 6, 7, 8].map((month) => ({
            label: `Preset ${month}`,
            value: `2026-0${month}-1${month}`,
          }))}
          onDateChange={changed}
        />
      )),
      act: (target, round) =>
        userEvent.click(
          [...document.querySelectorAll<HTMLElement>("button")].find(
            ({ textContent }) => textContent === `Preset ${round + 4}`,
          ) ?? target,
        ),
      state: pressedDays,
      last: ["18"],
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Cases };
