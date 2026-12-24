import { type Accessor, createMemo, createSignal, onCleanup, runWithOwner } from "solid-js";
import { platformTemporal } from "#/src/internal-temporal.ts";

const clockKey = Symbol("osechi.dates.today");

type TodayClock = {
  readonly today: Accessor<string>;
  readonly hold: () => () => void;
};

declare global {
  interface Document {
    [clockKey]?: TodayClock;
  }
}

function readClock() {
  const now = platformTemporal().Now.zonedDateTimeISO();
  const nextDay = now.add({ days: 1 }).startOfDay();
  return {
    today: now.toPlainDate().toString(),
    untilNextDay: nextDay.epochMilliseconds - now.epochMilliseconds,
  };
}

function createClock(removed: () => void): TodayClock {
  const [today, setToday] = createSignal(readClock().today, { ownedWrite: true });
  let holders = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const read = () => {
    clearTimeout(timer);
    const clock = readClock();
    setToday(clock.today);
    timer = setTimeout(read, clock.untilNextDay);
  };
  return {
    today,
    hold: () => {
      read();
      holders += 1;
      return () => {
        holders -= 1;
        if (holders > 0) return;
        clearTimeout(timer);
        removed();
      };
    },
  };
}

function clockOf(page: Document): TodayClock {
  page[clockKey] ??= runWithOwner(null, () => createClock(() => delete page[clockKey]));
  return page[clockKey];
}

export function createToday(): Accessor<string | undefined> {
  const clock = createMemo<TodayClock | undefined>(
    () => {
      const shared = clockOf(document);
      onCleanup(shared.hold());
      return shared;
    },
    { ssrSource: "client", loadingValue: undefined },
  );
  return () => clock()?.today();
}
