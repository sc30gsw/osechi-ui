import {
  type Accessor,
  createEffect,
  createSignal,
  createUniqueId,
  isHydrating,
  onSettled,
  untrack,
} from "solid-js";
import { isServer } from "@solidjs/web";
import { useCalendarLink } from "#/src/internal-calendar-link.tsx";
import { platformTemporal } from "#/src/internal-temporal.ts";
import type { DateStringValue } from "#/src/types.ts";

function readClock() {
  const now = platformTemporal().Now.zonedDateTimeISO();
  const nextDay = now.add({ days: 1 }).startOfDay();
  return {
    today: now.toPlainDate().toString(),
    untilNextDay: nextDay.epochMilliseconds - now.epochMilliseconds,
  };
}

export function readToday(): DateStringValue {
  return readClock().today;
}

type FirstToday = {
  readonly today: Accessor<DateStringValue>;
  readonly mark: Accessor<string | undefined>;
};

const serversDay = (prefix: string) =>
  document
    .querySelector(`[data-first-today^="${CSS.escape(prefix)}"]`)
    ?.getAttribute("data-first-today")
    ?.slice(prefix.length);

export function createFirstToday(): FirstToday {
  const prefix = `${createUniqueId()} `;
  const first = (isHydrating() ? serversDay(prefix) : undefined) ?? readToday();
  const [today, setToday] = createSignal(first);
  const [mark, setMark] = createSignal(isServer || isHydrating() ? `${prefix}${first}` : undefined);
  onSettled(() => {
    setMark(undefined);
    setToday(readToday());
  });
  return { today, mark };
}

export function createToday(date: Accessor<string>): Accessor<string | undefined> {
  const calendar = useCalendarLink();
  const [today, setToday] = createSignal<string | undefined>(untrack(() => calendar?.today()));
  createEffect(date, () => {
    let timer: ReturnType<typeof setTimeout>;
    const read = () => {
      const clock = readClock();
      setToday(clock.today);
      timer = setTimeout(read, clock.untilNextDay);
    };
    read();
    return () => clearTimeout(timer);
  });
  return today;
}
