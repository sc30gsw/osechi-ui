import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../../tests/support/built-libraries.ts";
import { type Cases, holding } from "#/tests/shown-value-case.ts";

const { DatePickerInput } = await builtLibraries<LibraryExports>();

declare module "#/tests/shown-value-case.ts" {
  interface CasesInTheirOwnFiles {
    readonly DatePickerInput: (typeof datePickerInputShownValue)["DatePickerInput"];
  }
}

const openCalendars = () => document.querySelectorAll<HTMLElement>(":popover-open");
const pressDay = (day: number) =>
  userEvent.click(
    openCalendars()[0]?.querySelector(`[aria-label="${day} April 2026"]`) as HTMLElement,
  );
const textAndCalendar = (target: HTMLElement) => ({
  text: target.textContent,
  openCalendars: openCalendars().length,
});
const popoverProps = { transitionProps: { duration: 0 } };

export const datePickerInputShownValue = {
  DatePickerInput: {
    "one day": {
      view: holding<string | null>(null, ({ given, changed }) => (
        <DatePickerInput
          aria-label="Visit"
          data-testid="target"
          defaultDate="2026-04-01"
          popoverProps={popoverProps}
          value={given()}
          onChange={changed}
        />
      )),
      act: async (target, round) => {
        await userEvent.click(target);
        await pressDay(9 + round);
      },
      state: textAndCalendar,
      last: { text: "April 13, 2026", openCalendars: 0 },
    },
    "a range": {
      view: holding<readonly [string | null, string | null]>([null, null], ({ given, changed }) => (
        <DatePickerInput
          aria-label="Stay"
          data-testid="target"
          defaultDate="2026-04-01"
          popoverProps={popoverProps}
          type="range"
          value={given() as [string | null, string | null] | undefined}
          onChange={changed}
        />
      )),
      act: async (target, round) => {
        if (round % 2 === 1) await userEvent.click(target);
        await pressDay(9 + round);
      },
      state: textAndCalendar,
      last: { text: "April 12, 2026 – April 13, 2026", openCalendars: 0 },
    },
    "the calendar opened again after its page was turned": {
      view: holding("2026-04-01", ({ given, changed }) => (
        <DatePickerInput
          aria-label="Visit"
          data-testid="target"
          date={given()}
          defaultDate="2026-04-01"
          nextLabel="Next month"
          popoverProps={popoverProps}
          onDateChange={changed}
        />
      )),
      act: async (target, round) => {
        if (round % 2 === 0) {
          openCalendars()[0]?.querySelector<HTMLElement>('[aria-label="Next month"]')?.focus();
          await userEvent.keyboard("{Enter}{Escape}");
        } else {
          await userEvent.click(target);
        }
      },
      state: textAndCalendar,
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Cases };
