import { render } from "@solidjs/web";
import * as fc from "fast-check";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { MiniCalendar } = await builtLibraries<LibraryExports>();

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  vi.restoreAllMocks();
  expect(gate.finishDescribed()).toEqual([]);
});

type Keeper = "calendar" | "app that takes a turn" | "app that refuses a turn";

type Settings = {
  date: string;
  numberOfDays: number;
  minDate: string | undefined;
  maxDate: string | undefined;
};

type Step =
  | { kind: "previous" | "next" }
  | { kind: "day"; at: number }
  | { kind: "settings"; change: Partial<Settings> };

const dayAfter = (date: string, days: number) =>
  Temporal.PlainDate.from(date).add({ days }).toString();

const someDate = fc.integer({ min: 0, max: 800 }).map((days) => dayAfter("2023-12-20", days));

const nearDate = fc.integer({ min: -12, max: 12 }).map((days) => dayAfter("2024-02-27", days));

const settings = fc.record<Settings>({
  date: fc.oneof(someDate, nearDate),
  numberOfDays: fc.integer({ min: 1, max: 9 }),
  minDate: fc.option(nearDate, { nil: undefined }),
  maxDate: fc.option(nearDate, { nil: undefined }),
});

const step: fc.Arbitrary<Step> = fc.oneof(
  { weight: 4, arbitrary: fc.record({ kind: fc.constantFrom("previous", "next") }) },
  { weight: 2, arbitrary: fc.record({ kind: fc.constant("day"), at: fc.nat({ max: 8 }) }) },
  {
    weight: 1,
    arbitrary: fc.record({
      kind: fc.constant("settings"),
      change: settings.chain((next) =>
        fc.constantFrom<Partial<Settings>>(
          { date: next.date },
          { numberOfDays: next.numberOfDays },
          { minDate: next.minDate },
          { maxDate: next.maxDate },
        ),
      ),
    }),
  },
);

function mounted(keeper: Keeper, first: Settings) {
  const host = document.createElement("div");
  document.body.append(host);
  const [given, setGiven] = createSignal(first);
  const heard: string[] = [];
  const isHeldByTheApp = keeper !== "calendar";
  const dispose = render(
    () => (
      <MiniCalendar
        date={isHeldByTheApp ? given().date : undefined}
        defaultDate={isHeldByTheApp ? undefined : first.date}
        numberOfDays={given().numberOfDays}
        getDayAriaLabel={(date) => date}
        minDate={given().minDate}
        maxDate={given().maxDate}
        onPrevious={() => heard.push("previous")}
        onNext={() => heard.push("next")}
        onChange={(date) => heard.push(`day ${date}`)}
        onDateChange={(date) => {
          heard.push(`date ${date}`);
          if (keeper === "app that takes a turn") setGiven((now) => ({ ...now, date }));
        }}
      />
    ),
    host,
  );
  flush();
  const buttons = () => [...host.querySelectorAll("button")];
  const written = (button: HTMLButtonElement) =>
    `${button.dataset.direction ?? button.ariaLabel}${button.disabled ? " off" : ""}`;
  return {
    buttons,
    heard,
    shown: () => buttons().map(written),
    change: (change: Partial<Settings>) => {
      setGiven((now) => ({ ...now, ...change }));
      flush();
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function modelOf(keeper: Keeper, first: Settings) {
  let now = first;
  const isBefore = (date: string) => now.minDate !== undefined && date < now.minDate;
  const isAfter = (date: string) => now.maxDate !== undefined && date > now.maxDate;
  const shown = () => [
    { name: "previous", isOff: isBefore(dayAfter(now.date, -1)) },
    ...Array.from({ length: now.numberOfDays }, (_, at) => dayAfter(now.date, at)).map((date) => ({
      name: date,
      isOff: isBefore(date) || isAfter(date),
    })),
    { name: "next", isOff: isAfter(dayAfter(now.date, now.numberOfDays)) },
  ];
  return {
    shown: () => shown().map(({ name, isOff }) => (isOff ? `${name} off` : name)),
    press: (at: number): string[] => {
      const pressed = shown()[at];
      if (pressed === undefined || pressed.isOff) return [];
      if (pressed.name !== "previous" && pressed.name !== "next") return [`day ${pressed.name}`];
      const date = dayAfter(
        now.date,
        pressed.name === "next" ? now.numberOfDays : -now.numberOfDays,
      );
      if (keeper !== "app that refuses a turn") now = { ...now, date };
      return [pressed.name, `date ${date}`];
    },
    change: (change: Partial<Settings>) => {
      const { date = now.date, ...rest } = change;
      now = { ...now, ...rest, date: keeper === "calendar" ? now.date : date };
    },
  };
}

test.for([
  "calendar",
  "app that takes a turn",
  "app that refuses a turn",
] as const satisfies readonly Keeper[])(
  "turns, presses and changes in any order show and tell what a plain model says, with the first day kept by the %s",
  async (keeper, context) => {
    await assertProperty(
      context,
      fc.property(settings, fc.array(step, { minLength: 1, maxLength: 12 }), (first, steps) => {
        using calendar = mounted(keeper, first);
        const model = modelOf(keeper, first);
        expect(calendar.shown(), "at first").toEqual(model.shown());
        for (const taken of steps) {
          calendar.heard.length = 0;
          if (taken.kind === "settings") {
            calendar.change(taken.change);
            model.change(taken.change);
          } else {
            const last = calendar.buttons().length - 1;
            const at = { previous: 0, next: last, day: 0 }[taken.kind];
            const pressed = taken.kind === "day" ? 1 + (taken.at % (last - 1)) : at;
            calendar.buttons()[pressed]?.click();
            flush();
            expect(calendar.heard, `heard after ${JSON.stringify(taken)}`).toEqual(
              model.press(pressed),
            );
          }
          expect(calendar.shown(), `shown after ${JSON.stringify(taken)}`).toEqual(model.shown());
        }
      }),
    );
  },
);

test("the first day stays the day it was at first when midnight passes, and a turn goes on from it", () => {
  let now = Temporal.ZonedDateTime.from("2026-12-31T23:59:59[Asia/Tokyo]");
  vi.spyOn(Temporal.Now, "zonedDateTimeISO").mockImplementation(() => now);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => <MiniCalendar numberOfDays={2} getDayAriaLabel={(date) => date} />,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const dates = () => {
    flush();
    return [...host.querySelectorAll("button[aria-pressed]")].map((day) => day.ariaLabel);
  };
  expect(dates(), "at first").toEqual(["2026-12-31", "2027-01-01"]);

  now = now.add({ days: 1 });
  expect(dates(), "after midnight").toEqual(["2026-12-31", "2027-01-01"]);
  host.querySelector<HTMLElement>('[data-direction="next"]')?.click();
  expect(dates(), "after a turn").toEqual(["2027-01-02", "2027-01-03"]);
});

test("getDayProps and monthLabelFormat are asked once for each day, and an element given as an icon or a month shows once", () => {
  const asked: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <MiniCalendar
        date="2026-01-31"
        numberOfDays={2}
        previousControlProps={{ children: <i>back</i> }}
        getDayProps={(date) => {
          asked.push(`props ${date}`);
          return {};
        }}
        monthLabelFormat={(date) => {
          asked.push(`month ${date}`);
          return <b>{date}</b>;
        }}
      />
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const [previous, first, second] = [...host.querySelectorAll("button")];
  expect(asked.toSorted()).toEqual([
    "month 2026-01-31",
    "month 2026-02-01",
    "props 2026-01-31",
    "props 2026-02-01",
  ]);
  expect(previous?.innerHTML).toBe("<i>back</i>");
  expect([first?.textContent, second?.textContent]).toEqual(["2026-01-31 31", "2026-02-01 1"]);
});
