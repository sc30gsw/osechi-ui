import { Group, Stack } from "@osechi/core";
import {
  assignTime,
  clampDate,
  getDefaultClampedDate,
  getEndOfWeek,
  getFormattedDate,
  getMonthDays,
  getQuarterStart,
  getStartOfWeek,
  getTimeRange,
  isSameMonth,
  isTimeAfter,
  isTimeBefore,
  toDateString,
  toDateTimeString,
} from "@osechi/dates";
import { createSignal, createStore, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  dateFunctionsFields,
  type DateFunctionsField,
  dateFunctionsSectionId,
  type dateFunctionsShown,
  sundayFirst,
} from "#/src/sections/date-functions-setups.ts";

const fields = Object.keys(dateFunctionsFields) as DateFunctionsField[];

export function DateFunctionsSection() {
  const [given, setGiven] = createStore<Record<DateFunctionsField, string>>({
    date: dateFunctionsFields.date.first,
    comparison: dateFunctionsFields.comparison.first,
    minDate: dateFunctionsFields.minDate.first,
    maxDate: dateFunctionsFields.maxDate.first,
    time: dateFunctionsFields.time.first,
    limit: dateFunctionsFields.limit.first,
  });
  const [fromSunday, setFromSunday] = createSignal(false);
  const [ofToday, setOfToday] = createSignal("");
  const take = (field: DateFunctionsField, { validity, value }: HTMLInputElement) => {
    if (validity.badInput) return;
    setGiven((draft) => {
      draft[field] = value;
    });
  };
  const firstDayOfWeek = () => (fromSunday() ? 0 : 1);
  const weeks = () => {
    const days = getMonthDays({
      month: given.date,
      firstDayOfWeek: firstDayOfWeek(),
      consistentWeeks: false,
    });
    return days.length > 0
      ? `${days.length} weeks, ${days.at(0)?.at(0)} to ${days.at(-1)?.at(-1)}`
      : "0 weeks";
  };
  const answers = {
    toDateString: () => toDateString(given.date),
    toDateTimeString: () => toDateTimeString(given.date),
    getFormattedDate: () =>
      getFormattedDate({
        type: "default",
        date: given.date,
        locale: "en",
        format: "MMMM D, YYYY",
        labelSeparator: "–",
      }),
    assignTime: () => assignTime(given.date, given.time),
    clampDate: () => clampDate(given.minDate, given.maxDate, given.date),
    getQuarterStart: () => getQuarterStart(given.date),
    getStartOfWeek: () => getStartOfWeek(given.date, firstDayOfWeek()),
    getEndOfWeek: () => getEndOfWeek(given.date, firstDayOfWeek()),
    getMonthDays: weeks,
    isSameMonth: () => String(isSameMonth(given.date, given.comparison)),
    isTimeBefore: () => String(isTimeBefore(given.time, given.limit)),
    isTimeAfter: () => String(isTimeAfter(given.time, given.limit)),
    getTimeRange: () =>
      getTimeRange({ startTime: given.time, endTime: given.limit, interval: "00:30" }).join(", "),
  } satisfies Record<keyof typeof dateFunctionsShown, () => string>;

  return (
    <section id={dateFunctionsSectionId} aria-label="Date functions">
      <h2>Date functions</h2>
      <Stack>
        <Group>
          <For each={fields}>
            {(field) => (
              <label>
                {dateFunctionsFields[field].label}{" "}
                <input
                  type={dateFunctionsFields[field].type}
                  value={given[field]}
                  onInput={(event) => take(field, event.currentTarget)}
                  onBlur={(event) => take(field, event.currentTarget)}
                />
              </label>
            )}
          </For>
          <label>
            <input
              type="checkbox"
              checked={fromSunday()}
              onChange={(event) => setFromSunday(event.currentTarget.checked)}
            />
            {sundayFirst}
          </label>
        </Group>
        <table>
          <tbody>
            <For each={Object.entries(answers)}>
              {([name, answer]) => (
                <tr>
                  <th scope="row">
                    <code>{name}</code>
                  </th>
                  <td>{answer()}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
        <p>
          <button
            type="button"
            onClick={() =>
              setOfToday(getDefaultClampedDate({ minDate: given.minDate, maxDate: given.maxDate }))
            }
          >
            Ask getDefaultClampedDate
          </button>{" "}
          <output>{ofToday()}</output>
        </p>
      </Stack>
    </section>
  );
}

placeOnPage(DateFunctionsSection, 137);
