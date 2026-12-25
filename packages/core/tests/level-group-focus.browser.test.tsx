import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  createStore,
  flush,
  Loading,
} from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { DatesProvider, DecadeLevelGroup, MonthLevelGroup, QuarterLevelGroup, YearLevelGroup } =
  await builtLibraries<LibraryExports>();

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
  const [month, setMonth] = createSignal(first);
  const turnBy = (months: number) => () => {
    const turn = () => {
      setMonth((shown) => monthOn(shown, months));
    };
    if (later === undefined) turn();
    else later(turn);
  };
  return () => <MonthLevelGroup month={month()} onPrevious={turnBy(-1)} onNext={turnBy(1)} />;
}

type Turning = {
  readonly page: Accessor<string>;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
};

const dated = (date: string) => ({ "data-date": date });

const turningGroups = [
  {
    of: "MonthLevelGroup",
    monthsPerPage: 1,
    view: (turning: Turning) => (
      <MonthLevelGroup
        month={turning.page()}
        onPrevious={turning.onPrevious}
        onNext={turning.onNext}
        getDayProps={dated}
      />
    ),
    from: "2022-03-28",
    steps: [
      ["ArrowLeft", "2022-03-27"],
      ["ArrowDown", "2022-04-03"],
      ["ArrowRight", "2022-04-04"],
    ],
  },
  {
    of: "YearLevelGroup",
    monthsPerPage: 12,
    view: (turning: Turning) => (
      <YearLevelGroup
        year={turning.page()}
        onPrevious={turning.onPrevious}
        onNext={turning.onNext}
        getMonthControlProps={dated}
      />
    ),
    from: "2022-01-01",
    steps: [
      ["ArrowLeft", "2021-12-01"],
      ["ArrowRight", "2022-01-01"],
      ["ArrowUp", "2021-10-01"],
      ["ArrowDown", "2022-01-01"],
    ],
  },
  {
    of: "QuarterLevelGroup",
    monthsPerPage: 12,
    view: (turning: Turning) => (
      <QuarterLevelGroup
        year={turning.page()}
        onPrevious={turning.onPrevious}
        onNext={turning.onNext}
        getQuarterControlProps={dated}
      />
    ),
    from: "2022-01-01",
    steps: [
      ["ArrowLeft", "2021-10-01"],
      ["ArrowRight", "2022-01-01"],
      ["ArrowUp", "2021-01-01"],
      ["ArrowDown", "2022-01-01"],
    ],
  },
  {
    of: "DecadeLevelGroup",
    monthsPerPage: 120,
    view: (turning: Turning) => (
      <DecadeLevelGroup
        decade={turning.page()}
        onPrevious={turning.onPrevious}
        onNext={turning.onNext}
        getYearControlProps={dated}
      />
    ),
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

function turnedGroup(view: (turning: Turning) => JSX.Element, monthsPerPage: number) {
  const [page, setPage] = createSignal("2022-04-11");
  const turnBy = (months: number) => () => {
    setPage((date) => monthOn(date, months));
  };
  return mounted(() =>
    view({ page, onPrevious: turnBy(-monthsPerPage), onNext: turnBy(monthsPerPage) }),
  );
}

test.for(turningGroups)("$of goes on in the page the app then shows, there and back", (group) => {
  using shown = turnedGroup(group.view, group.monthsPerPage);
  shown.host.querySelector<HTMLElement>(`[data-date="${group.from}"]`)?.focus();
  expect(focusedDate(), "at first").toBe(group.from);
  for (const [key, date] of group.steps) {
    expect(shown.press(key), `${key} is taken`).toBe(true);
    expect(focusedDate(), key).toBe(date);
  }
});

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
] as const)("$name turn the month of a MonthLevelGroup", ({ from, hide, steps }) => {
  using shown = turnedGroup(
    (turning) => (
      <MonthLevelGroup
        month={turning.page()}
        onPrevious={turning.onPrevious}
        onNext={turning.onNext}
        hideOutsideDates={hide}
        getDayProps={dated}
      />
    ),
    1,
  );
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

const nextFrame = () =>
  new Promise<void>((done) => {
    requestAnimationFrame(() => requestAnimationFrame(() => done()));
  });

async function turnedWhileLoading(
  steps: readonly { readonly from?: string; readonly key: string }[],
  shows: string,
  {
    leave = async () => {},
    hideOutsideDates = false,
  }: { leave?: () => Promise<void>; hideOutsideDates?: boolean } = {},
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
      <MonthLevelGroup
        month={month()}
        onNext={() => setMonth((date) => monthOn(date, 1))}
        hideOutsideDates={hideOutsideDates}
      />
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
  await nextFrame();
  return shown.host.querySelector(":focus")?.ariaLabel;
}

test("a turn that waits for the app's data takes the focus along only if the user is still there", async () => {
  using empty = mounted(() => <p>An empty place</p>);
  const steps = [{ from: "5 June 2022", key: "ArrowDown" }];
  expect(await turnedWhileLoading(steps, "2022-06-01"), "still there").toBe("12 June 2022");
  expect(
    await turnedWhileLoading(steps, "2022-06-01", { leave: () => userEvent.click(empty.host) }),
    "gone",
  ).toBeUndefined();
});

test("two turns asked for while the app's data loads leave the focus in the month then shown", async () => {
  using empty = mounted(() => <p>An empty place</p>);
  const steps = [{ from: "5 June 2022", key: "ArrowDown" }, { key: "ArrowDown" }];
  expect(await turnedWhileLoading(steps, "2022-07-01"), "still there").toBe("27 June 2022");
  expect(
    await turnedWhileLoading(steps, "2022-07-01", { leave: () => userEvent.click(empty.host) }),
    "gone",
  ).toBeUndefined();
});

test("two turns asked for while the app's data loads focus no day that hideOutsideDates hides", async () => {
  const steps = [{ from: "30 May 2022", key: "PageDown" }, { key: "PageDown" }];
  const focused = await turnedWhileLoading(steps, "2022-07-01", { hideOutsideDates: true });
  expect(focused).toBe("1 July 2022");
});

test.for([
  {
    makes: "disabled",
    month: "2022-05-01",
    given: { maxDate: "2022-06-10" },
    from: "16 May 2022",
    focused: "30 May 2022",
  },
  {
    makes: "hidden",
    month: "2022-03-01",
    given: { hideOutsideDates: true },
    from: "2 March 2022",
    focused: "1 April 2022",
  },
])("a late turn that leaves the focused day $makes focuses the month's tab stop", async (row) => {
  const [month, setMonth] = createSignal(row.month);
  const turns: (() => void)[] = [];
  using shown = mounted(() => (
    <MonthLevelGroup
      month={month()}
      onNext={() => turns.push(() => setMonth((date) => monthOn(date, 1)))}
      {...row.given}
    />
  ));
  shown.day(row.from).focus();
  shown.press("PageDown");
  shown.press("ArrowRight");
  const held = document.activeElement;

  turns[0]?.();
  flush();
  await nextFrame();
  expect(held?.isConnected, "the button stands").toBe(true);
  expect(shown.focused()).toBe(row.focused);
});

test("a turn from a click leaves the focus where the app puts it", () => {
  const [month, setMonth] = createSignal("2022-05-01");
  using note = mounted(() => <button>Note</button>);
  using shown = mounted(() => {
    createEffect(month, (page) => {
      if (page !== "2022-05-01") note.host.querySelector("button")?.focus();
    });
    return (
      <MonthLevelGroup
        month={month()}
        getDayProps={() => ({ onClick: () => setMonth("2022-06-01") })}
      />
    );
  });
  const last = shown.day("5 June 2022");
  last.focus();
  last.click();
  flush();
  expect(last.isConnected, "the row is gone").toBe(false);
  expect(shown.focused()).toBe("Note");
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
    <YearLevelGroup
      year="2022-01-01"
      onNext={() => asked.push("next")}
      onPrevious={() => asked.push("previous")}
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
  using shown = mounted(() => <MonthLevelGroup month={month()} onNext={() => {}} />);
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
    <MonthLevelGroup
      month="2022-04-01"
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
    <MonthLevelGroup
      month="2022-04-01"
      onNext={() => asked.push("next month")}
      getDayProps={() => prevented}
    />
  ));
  month.day("15 April 2022").focus();
  month.press("ArrowRight");
  expect(month.focused(), "a day").toBe("15 April 2022");
  month.day("1 May 2022").focus();
  month.press("ArrowRight");

  using year = mounted(() => (
    <YearLevelGroup year="2022-01-01" getMonthControlProps={() => prevented} />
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
      <MonthLevelGroup month="2022-04-01" numberOfColumns={columns()} withWeekNumbers />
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

test("a static group leaves the keys to what the app draws in a day", () => {
  using shown = mounted(() => (
    <MonthLevelGroup
      month="2022-04-01"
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

test("a prop that the app gives for the first time redraws no level, so the focus stays", () => {
  const [given, give] = createStore<{ title?: string }>({});
  using shown = mounted(() => <MonthLevelGroup month="2022-04-01" {...given} />);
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
