# @osechi/dates

Dates for Solid 2.0, on the platform's `Temporal` and `Intl`. `@osechi/dates` exports every component, function and type. Their doc comments, in `src` and in your editor, say what they do. This page covers what the doc comments leave out.

## Quickstart

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
vp run -r build
```

```ts
import { getFormattedDate, toDateString } from "@osechi/dates/functions";

toDateString(new Date(2021, 8, 13)); // "2021-09-13"

getFormattedDate({
  type: "range",
  date: ["2021-09-13", "2021-10-08"],
  locale: "en",
  format: "MMMM D, YYYY",
  labelSeparator: "–",
}); // "September 13, 2021 – October 8, 2021"
```

`@osechi/dates/functions` holds the date functions and their types, and loads neither JSX nor Solid. Use it wherever no bundler compiles JSX, such as a script or a server that plain Node runs. `@osechi/dates` exports the same functions beside the components, which ship as JSX, so plain Node cannot load it.

| Function                           | Gives                                                           |
| ---------------------------------- | --------------------------------------------------------------- |
| `toDateString`, `toDateTimeString` | a date as `YYYY-MM-DD`, or with its time                        |
| `getFormattedDate`                 | a date, several or a range as text                              |
| `assignTime`                       | a date at a time of the day                                     |
| `clampDate`                        | a date kept between an earliest and a latest one, with its time |
| `getDefaultClampedDate`            | today, or the bound when today is outside                       |
| `getQuarterStart`                  | the first day of the date's quarter                             |
| `getStartOfWeek`, `getEndOfWeek`   | the first and the last day of the date's week                   |
| `getMonthDays`                     | the weeks of a month, each with seven days                      |
| `isSameMonth`                      | whether two dates are in one month of one year                  |
| `getTimeRange`                     | the times from one to another at an interval                    |
| `isTimeBefore`, `isTimeAfter`      | whether a time is earlier or later than another                 |

## Styles and peers

A component needs a build with the Solid plugin and two stylesheets, in either order. The first holds the tokens that the second reads.

```ts
import "@osechi/core/styles.css";
import "@osechi/dates/styles.css";
```

In a Tailwind v4 app, import `@osechi/core/tailwind.css` and `@osechi/dates/tailwind.css` in their place.

The peers are `@osechi/core`, at the same version as this package, `solid-js` and `@solidjs/web`. `@osechi/core` has a peer of its own, `@osechi/primitives`, at that version too.

## Components

The package exports each component below with its props type, such as `CalendarProps`.

- `Calendar`, with `CalendarProps`
- `CalendarHeader`, with `CalendarHeaderProps`
- `DatePicker`, with `DatePickerProps`
- `DatePickerInput`, with `DatePickerInputProps`
- `Day`, with `DayProps`
- `MiniCalendar`, with `MiniCalendarProps`
- `Month`, with `MonthProps`
- `MonthPicker`, with `MonthPickerProps`
- `MonthPickerInput`, with `MonthPickerInputProps`
- `PickerControl`, with `PickerControlProps`
- `PickerInputBase`, with `PickerInputBaseProps`
- `QuarterPicker`, with `QuarterPickerProps`
- `QuarterPickerInput`, with `QuarterPickerInputProps`
- `TimeGrid`, with `TimeGridProps`
- `TimeInput`, with `TimeInputProps`
- `TimePicker`, with `TimePickerProps`
- `WeekPicker`, with `WeekPickerProps`
- `WeekPickerInput`, with `WeekPickerInputProps`
- `WeekdaysRow`, with `WeekdaysRowProps`
- `YearPicker`, with `YearPickerProps`
- `YearPickerInput`, with `YearPickerInputProps`

## Settings

`DatesProvider` gives every component of the package below it one locale and one first day of the week. `Month` also takes `weekendDays` and `consistentWeeks` from it. A month always has six weeks, so that no month is taller than another. `consistentWeeks: false` leaves out the weeks with no day of the month. A prop of a component wins over the provider, but `consistentWeeks` has no prop.

```tsx
import { DatesProvider, WeekdaysRow } from "@osechi/dates";

<DatesProvider settings={{ locale: "ja", firstDayOfWeek: 0 }}>
  <table>
    <thead>
      <WeekdaysRow />
    </thead>
  </table>
</DatesProvider>;
```

A component of your own reads the same settings with `useDatesContext`. Read each one from the object it returns, such as `dates.locale`: a setting taken out of the object misses later changes.

## Picking days, weeks, months, quarters and years

`DatePicker`, `WeekPicker`, `MonthPicker`, `QuarterPicker` and `YearPicker` are a `Calendar` that holds what is picked. `type` says how much: one date, several with `multiple`, or a `range`. Give `value` and `onChange` to hold it yourself, or `defaultValue` to start from.

```tsx
<DatePicker defaultValue="2026-03-14" onChange={(day) => save(day)} />;
<MonthPicker type="multiple" />;
<DatePicker
  type="range"
  numberOfColumns={2}
  presets={[{ label: "This weekend", value: ["2026-03-14", "2026-03-15"] }]}
/>;
```

A date comes back as `YYYY-MM-DD`, the first day of the week, month, quarter or year pressed. A preset of `DatePicker`, `MonthPicker` or `YearPicker` comes back as you gave it, without its time; one of `WeekPicker` or `QuarterPicker`, as the first day of its week or quarter. A range comes back with `null` as its end until the second press. Pressed in either order, its dates come back in date order.

## Picking them in a form

`DatePickerInput`, `WeekPickerInput`, `MonthPickerInput`, `QuarterPickerInput` and `YearPickerInput` show what is picked as text, and open its picker when they are pressed. `name` sends the dates with a form.

```tsx
<DatePickerInput label="Visit" name="visit" clearable onChange={(day) => save(day)} />;
<DatePickerInput type="range" label="Stay" valueFormat="YYYY/MM/DD" labelSeparator="to" />;
<DatePickerInput type="multiple" label="Days off" dropdownType="modal" />;
```

The dropdown closes once a date or a whole range is picked, unless `closeOnChange` is `false`. In a modal the dates wait for its button, unless `applyOnSubmit` is `false`. `createDatePickerInput` and the four like it open and close the dropdown from outside. `PickerInputBase` is the same input around content of your own.

## A calendar turned from outside

`createCalendar` holds the date and the level of a `Calendar`, or of a picker, outside it. Give what it returns to `controller`, and call its actions from anywhere.

```tsx
const calendar = createCalendar({ defaultDate: "2026-06-15" });

<button onClick={calendar.nextYear}>Next year</button>;
<button onClick={() => calendar.setLevel("decade")}>Years</button>;
<Calendar controller={calendar} />;
<p>{calendar.getDisplayedDate()}</p>;
```

`next` and `previous` turn the pages of the level shown. The actions step past `minDate` and `maxDate`.

## Control from outside

`createTimePicker` holds the time and the fields of a `TimePicker` outside it. Give what it returns to `controller`, and read it or call its actions from anywhere.

```tsx
const start = createTimePicker({ defaultValue: "09:00", format: () => "12h" });

<button onClick={() => start.setAmPm("pm")}>Afternoon</button>;
<button onClick={() => start.focus("minutes")}>Minutes</button>;
<TimePicker label="Start" controller={start} />;
<p>{start.getValue() || "No whole time yet"}</p>;
```

An option that can change is a function, such as `format`. The picker then ignores its own `value`, `defaultValue`, `onChange`, `type`, `format`, `amPmLabels`, `withSeconds`, `min`, `max` and `pasteSplit`.

## Sending dates with a form

`HiddenDatesInput` puts picked dates into the data of a form, under its `name`. `type` says how much is picked, and `withTime` sends the time too.

```tsx
import { HiddenDatesInput } from "@osechi/dates";

<form>
  <HiddenDatesInput type="range" value={["2026-03-14", "2026-03-20"]} name="stay" />
</form>;
```

The form sends `2026-03-14 – 2026-03-20` as `stay`. Several dates are separated by `, `. A range that has no end yet sends `2026-03-14 –`. No date, and a range without a start, send an empty text.

Give strings here when the server renders the form. A `Date` gives the day of the zone it is read in, and the browser keeps the text the server wrote until the value changes.

## An agent that fills in dates and times

Put `AgentFields` from `@osechi/core/agent` around the pickers, and an agent of UI SDK finds them by their labels. It fills a `TimePicker` with a text such as `9:05` or `2:30 PM`. Seconds in the text count only with `withSeconds`. It reads the times of a `TimeGrid` and chooses one by its value or by the text its button shows.

```tsx
import { AgentFields } from "@osechi/core/agent";
import { getTimeRange, TimeGrid, TimePicker } from "@osechi/dates";

<AgentFields>
  <TimePicker label="Start" min="10:00" max="18:00" />
  <TimeGrid
    role="group"
    aria-label="Visit"
    data={getTimeRange({ startTime: "10:00", endTime: "13:30", interval: "00:30" })}
  />
</AgentFields>;
```

The agent is told that a request failed when the time is outside `min` and `max`, when the text is no time, when the button of that time is disabled, or when the picker is disabled or read-only. For a `TimePicker`, the answer says whether the time went into the fields. It clears a `TimeGrid` only with `allowDeselect`.

The pickers of dates and their inputs, from `DatePicker` to `YearPickerInput`, take a date as `2026-04-12`. A month is also `2026-04`, and a year `2026`. Any date of a week, a month, a quarter or a year stands for the whole of it. `type="multiple"` and `type="range"` take a list of dates, and a range needs both its ends. A standalone picker also turns to the month of the new date. The calendar of an input stays closed.

```tsx
<AgentFields>
  <DatePickerInput label="Arrival" minDate="2026-04-01" clearable />
  <DatePicker role="group" aria-label="Stay" type="range" />
</AgentFields>
```

The agent is told that a request failed for a date that a person could not pick: one outside `minDate` and `maxDate`, one that `excludeDate` or `getDayProps` turns off, and any date while the picker is disabled or read-only. It empties one date only with `clearable` or `allowDeselect`, and a range with `allowSingleDateInRange` only with `clearable`.

## Temporal

The package calls the global `Temporal` and bundles no polyfill. In a browser or a server without it, load `temporal-polyfill` 0.3.0 or later, or `@js-temporal/polyfill` 0.5.0 or later, as the global before any date is read. Without either, the first call throws an error that names both.

The types of the package are built declarations, and some of them name `Temporal` too. Set `lib` in your `tsconfig.json` to `["ESNext", "DOM"]`, or add `"ESNext.Temporal"` to the list you have. With an older `lib`, `tsc` reports `Cannot find namespace 'Temporal'` in those declarations, unless `skipLibCheck` is on.

## Values

A value goes in as a string, a `Date`, a `Temporal.PlainDate` or a `Temporal.PlainDateTime`, and comes out as a string with no time zone. A plain date of the platform and one of a polyfill are both accepted, whichever the page has as its global.

A `Date`, a number, and a string with an offset such as `2021-09-13T00:00:00Z` name a moment, so the day they give depends on the time zone of the machine that reads them. A server and a browser in two zones can then render two days. That zone needs an IANA name such as `Asia/Tokyo`: a machine whose zone has no name is read as UTC. A string without an offset gives the same day everywhere.

`X` and `x` depend on that time zone too, whatever the value. They count an hour that the clock has twice as the first of the two, even for a `Date` in the second.

A string that is not `YYYY-MM-DD`, with or without a time, goes to `new Date(text)`, whose answer for most other forms depends on the engine.

The separators of that form may be missing, so `20210913103055` is read too. A part past its end moves into the next one, so `2021-02-31` is read as `2021-03-03`. A string outside the range of `Date` is written as `Invalid Date`.

## Times

A time is a string such as `18:30` or `18:30:15`, with no date and no time zone. Hours may pass 23, so the same string can hold a duration. A list from `getTimeRange` always has the seconds.

`TimeValue`, with `TimeValueProps`, writes one time as text, on the 24-hour or the 12-hour clock, and renders no element of its own.

`assignTime` needs the hours and the minutes. The other functions count a missing part as zero. A string with a part that is no number, such as `9:30 AM`, is neither before nor after any time.

## Format tokens

| Tokens                          | Written                                                                 |
| ------------------------------- | ----------------------------------------------------------------------- |
| `YYYY`, `YY`, `GGGG`            | Year, its last two digits, the year of the ISO week                     |
| `MMMM`, `MMM`, `MM`, `M`        | Month by name, short name or number                                     |
| `DD`, `D`, `Do`                 | Day of the month, `Do` with its ending in English only                  |
| `dddd`, `ddd`, `dd`, `d`        | Weekday by name, short name, two letters, or number from `0` for Sunday |
| `HH`, `H`, `hh`, `h`, `kk`, `k` | Hour from 0 to 23, 1 to 12, or 1 to 24                                  |
| `mm`, `m`, `ss`, `s`, `SSS`     | Minute, second, millisecond                                             |
| `A`, `a`                        | `AM` or `PM`, `am` or `pm`                                              |
| `Q`, `WW`, `W`                  | Quarter, ISO week                                                       |
| `X`, `x`                        | Unix seconds or milliseconds of the date and time in the local zone     |
| `Z`, `ZZ`, `z`, `zzz`           | Nothing, since a value has no zone                                      |
| `[text]`                        | `text` as it stands                                                     |

Every name comes from `Intl` in the Gregorian calendar, so it can change with the version of the browser's language data, and an app cannot define a language. A formatter function writes what the tokens cannot. An underscore in a tag is read as a hyphen, so `pt_BR` is `pt-BR`. Any other tag that is no BCP 47 tag, such as `pt-`, and a language that `Intl` does not know are written in English.

- A month beside a day token takes the form the language uses there, so Russian writes `13 сентября 2021` and `сентябрь 2021`.
- `dd` cuts the short weekday to two letters. Where two days would then read the same, as in Arabic, Vietnamese and Indonesian, it writes the narrow names, or the whole short names if those repeat too.
- `A` writes the day period of `Intl` in a language not written in Latin letters, such as `午前` in Japanese.
