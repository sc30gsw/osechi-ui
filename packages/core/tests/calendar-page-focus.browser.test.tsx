import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createMemo, createSignal, createStore, flush, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { Calendar, DatesProvider } = await builtLibraries<LibraryExports>();

function mounted(view: () => JSX.Element, into: Element | ShadowRoot = document.body) {
  const host = document.createElement("div");
  into.append(host);
  const dispose = render(view, host);
  flush();
  const root = () => host.getRootNode() as Document | ShadowRoot;
  const day = (name: string) => {
    const found = host.querySelector<HTMLElement>(`button[aria-label="${name}"]`);
    if (found === null) throw new Error(`No day is named ${name}.`);
    return found;
  };
  return {
    host,
    day,
    focused: () => root().activeElement?.ariaLabel ?? root().activeElement?.textContent,
    press: (key: string) => {
      const taken = !root().activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true }),
      );
      flush();
      return taken;
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const monthOn = (date: string, months: number) =>
  Temporal.PlainDate.from(date).add({ months }).toString();

function pagedMonth(first: string, later?: (turn: () => void) => void) {
  const [date, setDate] = createSignal(first);
  const turnTo = (next: string) => {
    const turn = () => {
      setDate(next);
    };
    if (later === undefined) turn();
    else later(turn);
  };
  return () => (
    <DatesProvider settings={{ consistentWeeks: false }}>
      <Calendar date={date()} onDateChange={turnTo} />
    </DatesProvider>
  );
}

const dated = (date: string) => ({ "data-date": date });

const turningLevels = [
  {
    level: "month",
    from: "2022-03-28",
    steps: [
      ["ArrowLeft", "2022-03-27"],
      ["ArrowDown", "2022-04-03"],
      ["ArrowRight", "2022-04-04"],
    ],
  },
  {
    level: "year",
    from: "2022-01-01",
    steps: [
      ["ArrowLeft", "2021-12-01"],
      ["ArrowRight", "2022-01-01"],
      ["ArrowUp", "2021-10-01"],
      ["ArrowDown", "2022-01-01"],
    ],
  },
  {
    level: "decade",
    from: "2020-01-01",
    steps: [
      ["ArrowLeft", "2019-01-01"],
      ["ArrowRight", "2020-01-01"],
      ["ArrowUp", "2019-01-01"],
      ["ArrowDown", "2020-01-01"],
    ],
  },
] as const;

const focusedDate = () =>
  document.activeElement instanceof HTMLElement ? document.activeElement.dataset.date : undefined;

test.for(turningLevels)(
  "an arrow key past the edge of the $level level goes on in the page before, and back",
  ({ level, from, steps }) => {
    using shown = mounted(() => (
      <Calendar
        level={level}
        defaultDate="2022-04-11"
        getDayProps={dated}
        getMonthControlProps={dated}
        getYearControlProps={dated}
      />
    ));
    shown.host.querySelector<HTMLElement>(`[data-date="${from}"]`)?.focus();
    expect(focusedDate(), "at first").toBe(from);
    for (const [key, date] of steps) {
      expect(shown.press(key), `${key} is taken`).toBe(true);
      expect(focusedDate(), key).toBe(date);
    }
  },
);

test.for([
  {
    name: "Page Down and Page Up",
    from: "2022-04-17",
    hide: false,
    steps: [
      ["PageDown", "2022-05-17"],
      ["PageUp", "2022-04-17"],
    ],
  },
  {
    name: "an arrow key past the last day with hideOutsideDates",
    from: "2022-04-30",
    hide: true,
    steps: [
      ["ArrowRight", "2022-05-01"],
      ["ArrowLeft", "2022-04-30"],
    ],
  },
] as const)("$name turn the month", ({ from, hide, steps }) => {
  using shown = mounted(() => (
    <Calendar defaultDate="2022-04-11" hideOutsideDates={hide} getDayProps={dated} />
  ));
  shown.host.querySelector<HTMLElement>(`[data-date="${from}"]`)?.focus();
  for (const [key, date] of steps) {
    shown.press(key);
    expect(focusedDate(), key).toBe(date);
  }
});

test("focus waits for an app that turns the page later", () => {
  const turns: (() => void)[] = [];
  using shown = mounted(pagedMonth("2022-04-01", (turn) => turns.push(turn)));
  shown.day("1 May 2022").focus();
  shown.press("ArrowRight");
  expect(shown.focused(), "before the turn").toBe("1 May 2022");

  turns[0]?.();
  flush();
  expect(shown.focused(), "after it").toBe("2 May 2022");
});

test("a page that turns after the user has gone elsewhere takes no focus", () => {
  const turns: (() => void)[] = [];
  using shown = mounted(pagedMonth("2022-04-01", (turn) => turns.push(turn)));
  using other = mounted(() => <button>Elsewhere</button>);
  shown.day("1 May 2022").focus();
  shown.press("ArrowRight");
  other.host.querySelector("button")?.focus();

  turns[0]?.();
  flush();
  expect(shown.focused()).toBe("Elsewhere");
});

test("a page that turns after the user pressed an empty place takes no focus, though the day's row is gone", async () => {
  const turns: (() => void)[] = [];
  using shown = mounted(pagedMonth("2022-05-01", (turn) => turns.push(turn)));
  using empty = mounted(() => <p>An empty place</p>);
  const last = shown.day("5 June 2022");
  last.focus();
  shown.press("ArrowDown");
  await userEvent.click(empty.host);
  expect(document.activeElement).toBe(document.body);

  turns[0]?.();
  flush();
  expect(last.isConnected, "the row is gone").toBe(false);
  expect(document.activeElement).toBe(document.body);
});

async function turnedWhileLoading(
  steps: readonly { readonly from?: string; readonly key: string }[],
  shows: string,
  leave: () => Promise<void> = async () => {},
) {
  const [month, setMonth] = createSignal("2022-05-01");
  const loads: (() => void)[] = [];
  const events = createMemo(async () => {
    const shown = month();
    if (shown !== "2022-05-01") await new Promise<void>((done) => loads.push(done));
    return `Events of ${shown}`;
  });
  using shown = mounted(() => (
    <Loading>
      <p>{events()}</p>
      <DatesProvider settings={{ consistentWeeks: false }}>
        <Calendar date={month()} onNextMonth={() => setMonth((date) => monthOn(date, 1))} />
      </DatesProvider>
    </Loading>
  ));
  await expect.poll(() => shown.host.textContent).toContain("Events of 2022-05-01");
  for (const { from, key } of steps) {
    if (from !== undefined) shown.day(from).focus();
    shown.press(key);
  }
  expect(shown.host.querySelector("[data-level-control]")?.textContent, "it waits").toBe(
    "May 2022",
  );
  await leave();
  for (const load of loads) load();
  await expect.poll(() => shown.host.textContent).toContain(`Events of ${shows}`);
  return shown.host.querySelector(":focus")?.ariaLabel;
}

test("a turn that waits for the app's data takes the focus along only if the user is still there", async () => {
  using empty = mounted(() => <p>An empty place</p>);
  const steps = [{ from: "5 June 2022", key: "ArrowDown" }];
  expect(await turnedWhileLoading(steps, "2022-06-01"), "still there").toBe("12 June 2022");
  expect(
    await turnedWhileLoading(steps, "2022-06-01", () => userEvent.click(empty.host)),
    "gone",
  ).toBeUndefined();
});

test("two turns asked for while the app's data loads leave the focus in the month then shown", async () => {
  using empty = mounted(() => <p>An empty place</p>);
  const steps = [{ from: "5 June 2022", key: "ArrowDown" }, { key: "ArrowDown" }];
  expect(await turnedWhileLoading(steps, "2022-07-01"), "still there").toBe("27 June 2022");
  expect(
    await turnedWhileLoading(steps, "2022-07-01", () => userEvent.click(empty.host)),
    "gone",
  ).toBeUndefined();
});

test.for(["End", "ArrowLeft"])(
  "a turn that comes after a later %s and takes the row of the focused day away focuses the month's tab stop",
  (key) => {
    const turns: (() => void)[] = [];
    using shown = mounted(pagedMonth("2022-05-01", (turn) => turns.push(turn)));
    const last = shown.day("5 June 2022");
    last.focus();
    shown.press("ArrowDown");
    shown.press(key);

    turns[0]?.();
    flush();
    expect(last.isConnected, "the row is gone").toBe(false);
    expect(shown.focused()).toBe("30 May 2022");
  },
);

test("focus goes on when the turn takes the row of the focused day away", () => {
  using shown = mounted(pagedMonth("2022-05-01"));
  const last = shown.day("5 June 2022");
  last.focus();
  shown.press("ArrowDown");
  expect(last.isConnected, "the row is gone").toBe(false);
  expect(shown.focused()).toBe("12 June 2022");
});

test("focus stays when the app does not turn the page", () => {
  const asked: string[] = [];
  using shown = mounted(() => (
    <Calendar
      level="year"
      date="2022-01-01"
      onNextYear={() => asked.push("next")}
      onPreviousYear={() => asked.push("previous")}
    />
  ));
  const [first] = shown.host.querySelectorAll<HTMLElement>("td button");
  first?.focus();
  shown.press("ArrowLeft");
  expect(asked).toEqual(["previous"]);
  expect(shown.focused()).toBe("Jan");
});

test.for([
  { month: "2026-04-01", day: "1 May 2026", key: "PageDown", label: "May 2026" },
  { month: "2026-03-01", day: "23 February 2026", key: "PageUp", label: "February 2026" },
])("$key on $day, drawn outside its month, turns one page and keeps the focus", (row) => {
  using shown = mounted(pagedMonth(row.month));
  shown.day(row.day).focus();
  shown.press(row.key);
  expect(shown.host.querySelector("[data-level-control]")?.textContent).toBe(row.label);
  expect(shown.focused()).toBe(row.day);
});

test("a turn that the app refused does not move the focus at a later turn, once another key was pressed", () => {
  const [month, setMonth] = createSignal("2022-04-01");
  using shown = mounted(() => (
    <DatesProvider settings={{ consistentWeeks: false }}>
      <Calendar date={month()} />
    </DatesProvider>
  ));
  const day = shown.day("1 May 2022");
  day.focus();
  shown.press("ArrowRight");
  shown.press("End");
  expect(shown.focused(), "refused").toBe("1 May 2022");

  setMonth("2022-05-01");
  flush();
  expect(shown.day("29 May 2022")).toBe(day);
  expect(shown.focused()).toBe("29 May 2022");
});

test("the app's onKeyDown of a day runs first, and stopping the event does not stop the arrow", () => {
  const heard: string[] = [];
  using shown = mounted(() => (
    <Calendar
      date="2022-04-01"
      getDayProps={(date) => ({
        onKeyDown: (event) => {
          event.stopPropagation();
          heard.push(`${event.key} on ${date}, ${String(event.defaultPrevented)}`);
        },
      })}
    />
  ));
  shown.day("15 April 2022").focus();
  shown.press("ArrowRight");
  expect(heard).toEqual(["ArrowRight on 2022-04-15, false"]);
  expect(shown.focused()).toBe("16 April 2022");
});

test("a key whose default the app's onKeyDown prevents moves no focus and turns no page", () => {
  const asked: string[] = [];
  const prevented = { onKeyDown: (event: KeyboardEvent) => event.preventDefault() };
  using month = mounted(() => (
    <Calendar
      date="2022-04-01"
      onNextMonth={() => asked.push("next month")}
      getDayProps={() => prevented}
    />
  ));
  month.day("15 April 2022").focus();
  month.press("ArrowRight");
  expect(month.focused(), "a day").toBe("15 April 2022");
  month.day("1 May 2022").focus();
  month.press("ArrowRight");

  using year = mounted(() => (
    <Calendar level="year" date="2022-01-01" getMonthControlProps={() => prevented} />
  ));
  year.host.querySelector<HTMLElement>("td button")?.focus();
  year.press("ArrowRight");
  expect(year.focused(), "a month").toBe("Jan");
  expect(asked).toEqual([]);
});

test("the keys follow a change of the columns, the week numbers and the provider's first day of the week", () => {
  const [columns, setColumns] = createSignal(1);
  const [firstDayOfWeek, setFirstDayOfWeek] = createSignal<0 | 1>(1);
  using shown = mounted(() => (
    <DatesProvider settings={{ firstDayOfWeek: firstDayOfWeek() }}>
      <Calendar date="2022-04-01" numberOfColumns={columns()} withWeekNumbers />
    </DatesProvider>
  ));
  shown.day("15 April 2022").focus();
  shown.press("Home");
  expect(shown.focused(), "Monday").toBe("11 April 2022");

  setFirstDayOfWeek(0);
  setColumns(2);
  flush();
  shown.day("15 April 2022").focus();
  shown.press("Home");
  expect(shown.focused(), "Sunday").toBe("10 April 2022");
  shown.press("PageDown");
  expect(shown.focused(), "the second page").toBe("10 May 2022");
});

test("a static calendar leaves the keys to what the app draws in a day", () => {
  using shown = mounted(() => (
    <Calendar
      date="2022-04-01"
      static
      renderDay={(date) =>
        date === "2022-04-15" ? <input aria-label="Note" value="abc" /> : undefined
      }
    />
  ));
  shown.host.querySelector("input")?.focus();
  expect(shown.press("ArrowLeft")).toBe(false);
  expect(shown.focused()).toBe("Note");
});

test("the keys and a turn work in a shadow root", () => {
  const outer = document.createElement("div");
  document.body.append(outer);
  {
    using shown = mounted(pagedMonth("2022-05-01"), outer.attachShadow({ mode: "open" }));
    shown.day("4 June 2022").focus();
    shown.press("ArrowRight");
    expect(shown.focused(), "on the page").toBe("5 June 2022");
    shown.press("ArrowDown");
    expect(shown.focused(), "after a turn").toBe("12 June 2022");
  }
  outer.remove();
});

test("a prop that the app gives for the first time redraws no page, so the focus stays", () => {
  const [given, give] = createStore<{ title?: string }>({});
  using shown = mounted(() => <Calendar date="2022-04-01" {...given} />);
  const day = shown.day("12 April 2022");
  day.focus();
  give((draft) => {
    draft.title = "Pick a day";
  });
  flush();
  expect(shown.host.querySelector("[title]")).not.toBeNull();
  expect(shown.day("12 April 2022")).toBe(day);
  expect(shown.focused()).toBe("12 April 2022");
});

test("Enter held on an arrow turns to the last page, and presses nothing there", async () => {
  const picked: string[] = [];
  using shown = mounted(() => (
    <Calendar
      defaultLevel="year"
      defaultDate="2024-01-01"
      maxDate="2025-06-15"
      onMonthSelect={(date) => picked.push(date)}
    />
  ));
  shown.host.querySelector<HTMLElement>('[data-direction="next"]')?.focus();
  await userEvent.keyboard("{Enter>4/}");
  flush();
  expect(shown.host.querySelector("[data-level-control]")?.textContent).toBe("2025");
  expect(shown.focused(), "the tab stop of the months").toBe("Jan");
  expect(picked).toEqual([]);
  await userEvent.keyboard("{Enter}");
  expect(picked, "a press of its own").toEqual(["2025-01-01"]);
});

test("Enter held on a control of the app that moves the focus to a day presses nothing there", async () => {
  const turned: string[] = [];
  using shown = mounted(() => (
    <>
      <Calendar defaultDate="2024-01-01" onDateChange={(date) => turned.push(date)} />
      <button
        type="button"
        onClick={() => shown.host.querySelector<HTMLElement>('[data-direction="next"]')?.focus()}
      >
        Go
      </button>
    </>
  ));
  const next = shown.host.querySelector<HTMLElement>('[data-direction="next"]');
  next?.focus();
  await userEvent.keyboard("{Enter}");
  expect(turned).toEqual(["2024-02-01"]);
  [...shown.host.querySelectorAll("button")].at(-1)?.focus();
  await userEvent.keyboard("{Enter>4/}");
  expect(document.activeElement).toBe(next);
  expect(turned).toEqual(["2024-02-01"]);
});
