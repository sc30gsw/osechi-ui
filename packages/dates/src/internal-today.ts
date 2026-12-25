import { type Accessor, createEffect, createSignal } from "solid-js";
import { platformTemporal } from "#/src/internal-temporal.ts";

function readClock() {
  const now = platformTemporal().Now.zonedDateTimeISO();
  const nextDay = now.add({ days: 1 }).startOfDay();
  return {
    today: now.toPlainDate().toString(),
    untilNextDay: nextDay.epochMilliseconds - now.epochMilliseconds,
  };
}

export function readToday(): string {
  return readClock().today;
}

export function createToday(date: Accessor<string>): Accessor<string | undefined> {
  const [today, setToday] = createSignal<string>();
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
