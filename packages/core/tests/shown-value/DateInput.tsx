import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../../tests/support/built-libraries.ts";
import { type Cases, holding } from "#/tests/shown-value-case.ts";

const { DateInput } = await builtLibraries<LibraryExports>();

declare module "#/tests/shown-value-case.ts" {
  interface CasesInTheirOwnFiles {
    readonly DateInput: (typeof dateInputShownValue)["DateInput"];
  }
}

const openCalendars = () => document.querySelectorAll<HTMLElement>(":popover-open");
const textAndCalendar = (target: HTMLElement) => ({
  text: (target as HTMLInputElement).value,
  openCalendars: openCalendars().length,
});
const days = [10, 11, 12, 13];
const popoverProps = { transitionProps: { duration: 0 } };

export const dateInputShownValue = {
  DateInput: {
    "a picked day": {
      view: holding<string | null>(null, ({ given, changed }) => (
        <DateInput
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
        await userEvent.click(
          openCalendars()[0]?.querySelector(
            `[aria-label="${9 + round} April 2026"]`,
          ) as HTMLElement,
        );
      },
      state: textAndCalendar,
      last: { text: "April 13, 2026", openCalendars: 0 },
    },
    "a preset": {
      view: holding<string | null>(null, ({ given, changed }) => (
        <DateInput
          aria-label="Visit"
          data-testid="target"
          defaultDate="2026-04-01"
          popoverProps={popoverProps}
          presets={days.map((day) => ({ label: `Day ${day}`, value: `2026-04-${day}` }))}
          value={given()}
          onChange={changed}
        />
      )),
      act: async (target, round) => {
        await userEvent.click(target);
        const named = `Day ${days[round - 1]}`;
        await userEvent.click(
          [...(openCalendars()[0]?.querySelectorAll("button") ?? [])].find(
            ({ textContent }) => textContent === named,
          ) as HTMLElement,
        );
      },
      state: textAndCalendar,
      last: { text: "April 13, 2026", openCalendars: 0 },
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Cases };
