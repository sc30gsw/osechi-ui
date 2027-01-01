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
      act: (target) =>
        userEvent.click(target.querySelector('[aria-label="Next month"]') as HTMLElement),
      state: (target) => target.textContent,
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Cases };
