import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { action, createEffect, createRoot, createSignal, flush, onSettled, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";

const { Calendar, createCalendar } = await builtLibraries<LibraryExports>();

type Options = Parameters<typeof createCalendar>[0];
type Controller = ReturnType<typeof createCalendar>;

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  flush();
  const turn = (to: "next" | "previous") => {
    host.querySelector<HTMLElement>(`[data-direction="${to}"]`)?.click();
    flush();
  };
  return {
    host,
    turn,
    labels: () =>
      [...host.querySelectorAll("[data-level-control]")].map((each) => each.textContent),
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function alone(options?: Options) {
  const { controller, dispose } = createRoot((dispose) => ({
    controller: createCalendar(options),
    dispose,
  }));
  return {
    controller,
    act: (change: (controller: Controller) => void) => {
      change(controller);
      flush();
    },
    [Symbol.dispose]: dispose,
  };
}

function controlled(options: Options, draw: (controller: Controller) => JSX.Element) {
  const held = alone(options);
  const shown = mounted(() => draw(held.controller));
  return {
    ...shown,
    ...held,
    [Symbol.dispose]() {
      shown[Symbol.dispose]();
      held[Symbol.dispose]();
    },
  };
}

test("the calendar shows what its controller holds, and ignores its own date and level props", () => {
  using shown = controlled({ defaultDate: "2022-04-11", defaultLevel: "year" }, (controller) => (
    <Calendar controller={controller} date="2010-01-01" level="decade" defaultLevel="decade" />
  ));
  expect(shown.labels()).toEqual(["2022"]);
  shown.turn("next");
  expect(shown.labels()).toEqual(["2023"]);
  expect(shown.controller.getDate()).toBe("2023-04-11");
  expect(shown.controller.getLevel()).toBe("year");
});

test("the actions of the controller turn the calendar on the page", () => {
  using shown = controlled({ defaultDate: "2022-04-11" }, (controller) => (
    <Calendar controller={controller} />
  ));
  shown.act(({ nextYear }) => nextYear());
  expect(shown.labels()).toEqual(["April 2023"]);
  shown.act(({ setLevel }) => setLevel("year"));
  expect(shown.labels()).toEqual(["2023"]);
  shown.act(({ previous }) => previous());
  expect(shown.labels()).toEqual(["2022"]);
  shown.act(({ setDate, setLevel }) => {
    setDate(new Date(2025, 7, 11));
    setLevel("month");
  });
  expect(shown.labels()).toEqual(["August 2025"]);
});

test("a step goes as far as the arrows of the calendar, and steps in one go add up", () => {
  using shown = controlled({ defaultDate: "2022-04-11" }, (controller) => (
    <Calendar controller={controller} numberOfColumns={2} />
  ));
  shown.act(({ nextMonth }) => nextMonth());
  expect(shown.labels()).toEqual(["June 2022", "July 2022"]);
  shown.turn("next");
  expect(shown.labels()).toEqual(["August 2022", "September 2022"]);
  shown.act(({ setLevel, next, previousMonth }) => {
    previousMonth();
    previousMonth();
    setLevel("year");
    next();
  });
  expect(shown.labels()).toEqual(["2024", "2025"]);
  expect(shown.controller.getDate()).toBe("2024-04-11");
});

test("a level asked for stays within minLevel and maxLevel, and the displayed level does too", () => {
  using shown = controlled({ defaultDate: "2022-04-11", defaultLevel: "decade" }, (controller) => (
    <Calendar controller={controller} maxLevel="year" />
  ));
  expect(shown.controller.getLevel(), "held").toBe("decade");
  expect(shown.controller.getDisplayedLevel(), "displayed").toBe("year");
  shown.act(({ next }) => next());
  expect(shown.controller.getDate(), "a step of the level displayed").toBe("2023-04-11");
  shown.act(({ setLevel }) => setLevel("month"));
  shown.act(({ setLevel }) => setLevel("decade"));
  expect(shown.controller.getLevel(), "asked for").toBe("year");
});

test("without a date the controller knows the day that the calendar shows, while the calendar is on the page", () => {
  const [isShown, setShown] = createSignal(true);
  using shown = controlled({}, (controller) => (
    <Show when={isShown()}>
      <Calendar controller={controller} maxDate="2022-04-11" />
    </Show>
  ));
  expect(shown.controller.getDate()).toBeNull();
  expect(shown.controller.getDisplayedDate()).toBe("2022-04-11");
  setShown(false);
  flush();
  expect(shown.controller.getDisplayedDate(), "gone").toBeNull();
  shown.act(({ next }) => next());
  expect(shown.controller.getDate(), "a step of nothing").toBeNull();
  setShown(true);
  flush();
  shown.act(({ previousMonth }) => previousMonth());
  expect(shown.labels()).toEqual(["March 2022"]);
});

test("without a calendar a controller steps by one page of its level", () => {
  using held = alone({ defaultDate: "2022-04-11" });
  const after = (change: (controller: Controller) => void) => {
    held.act(change);
    return held.controller.getDate();
  };
  expect(after(({ next }) => next())).toBe("2022-05-11");
  expect(after(({ previousMonth }) => previousMonth())).toBe("2022-04-11");
  expect(after(({ nextDecade }) => nextDecade())).toBe("2032-04-11");
  expect(after(({ previousDecade }) => previousDecade())).toBe("2022-04-11");
  expect(after(({ previousYear }) => previousYear())).toBe("2021-04-11");
  held.act(({ setLevel }) => setLevel("decade"));
  expect(after(({ previous }) => previous())).toBe("2011-04-11");
  using empty = alone();
  expect(empty.controller.getLevel()).toBe("month");
  empty.act(({ next }) => next());
  expect(empty.controller.getDate()).toBeNull();
});

test("an app that holds the date and the level gets each request and may refuse it", () => {
  const asked: string[] = [];
  using held = alone({
    date: () => "2022-04-11",
    onDateChange: (date) => asked.push(date),
    level: () => "month",
    onLevelChange: (level) => asked.push(level),
  });
  held.act(({ nextYear, setLevel }) => {
    nextYear();
    setLevel("decade");
  });
  expect(asked).toEqual(["2023-04-11", "decade"]);
  expect(held.controller.getDate()).toBe("2022-04-11");
  expect(held.controller.getLevel()).toBe("month");
  expect(held.controller.isDateReadOnly()).toBe(false);
  using fixed = alone({ date: () => "2022-04-11" });
  expect(fixed.controller.isDateReadOnly()).toBe(true);
});

test("the native selects are disabled where the controller takes no other date", () => {
  using fixed = controlled({ date: () => "2022-04-11" }, (controller) => (
    <Calendar controller={controller} withNativeLevelSelect />
  ));
  expect(fixed.host.querySelectorAll("select:disabled")).toHaveLength(2);
  using free = controlled({ defaultDate: "2022-04-11" }, (controller) => (
    <Calendar controller={controller} withNativeLevelSelect />
  ));
  expect(free.host.querySelectorAll("select:enabled")).toHaveLength(2);
});

test("a step counts from the date and the level that the app has come to hold", () => {
  const [date, setDate] = createSignal<string>();
  const [level, setLevel] = createSignal<"month">();
  const asked: string[] = [];
  using held = alone({
    date,
    defaultDate: "2026-01-15",
    onDateChange: (next) => asked.push(next),
    level,
  });
  held.act(({ next }) => next());
  held.act(({ setLevel }) => setLevel("year"));
  setDate("2026-01-15");
  setLevel("month");
  flush();
  held.act(({ next }) => next());
  expect(asked).toEqual(["2026-02-15", "2026-02-15"]);
});

test("a controller keeps the calendar that stays when another one leaves", () => {
  const [isShown, setShown] = createSignal(true);
  using shown = controlled({}, (controller) => (
    <>
      <Calendar controller={controller} maxDate="2022-04-11" />
      <Show when={isShown()}>
        <Calendar controller={controller} maxDate="2022-04-11" />
      </Show>
    </>
  ));
  setShown(false);
  flush();
  expect(shown.controller.getDisplayedDate()).toBe("2022-04-11");
  shown.act(({ previous }) => previous());
  expect(shown.labels()).toEqual(["March 2022"]);
});

test("a part that a press mounts can ask for a level as it settles", async () => {
  const [isShown, show] = createSignal(false);
  using held = alone({});
  function Opener() {
    onSettled(() => held.controller.setLevel("year"));
    return <Calendar controller={held.controller} />;
  }
  using page = mounted(() => (
    <>
      <button type="button" onClick={() => show(true)}>
        Open
      </button>
      <Show when={isShown()}>
        <Opener />
      </Show>
    </>
  ));
  await userEvent.click(page.host.querySelector("button") ?? page.host);
  flush();
  expect(held.controller.getLevel()).toBe("year");
  expect(page.host.querySelector("[data-calendar]")).not.toBeNull();
});

for (const [from, startedBy] of [
  [
    "the body of an action",
    (step: () => void) => {
      const run = action(function* () {
        step();
        yield Promise.resolve();
      });
      return () => void run();
    },
  ],
  [
    "an effect",
    (step: () => void) => {
      const [isAsked, askFor] = createSignal(false);
      createEffect(isAsked, (asked) => {
        if (asked) step();
      });
      return () => askFor(true);
    },
  ],
] as const) {
  test(`a step from ${from} that a press starts turns the calendar, tells the app and reports no Solid diagnostic`, async () => {
    const diagnostics = openSolidDiagnosticsGate();
    const asked: string[] = [];
    using held = alone({ defaultDate: "2022-04-11", onDateChange: (date) => asked.push(date) });
    function Page() {
      const start = startedBy(held.controller.next);
      return (
        <>
          <button type="button" onClick={start}>
            Start
          </button>
          <Calendar controller={held.controller} />
        </>
      );
    }
    using page = mounted(() => <Page />);
    await userEvent.click(page.host.querySelector("button") ?? page.host);
    await expect.poll(page.labels).toEqual(["May 2022"]);
    expect(asked).toEqual(["2022-05-11"]);
    expect(diagnostics.finish()).toEqual([]);
  });
}

test("the app hears last the date that its own effect put in place of the one pressed", async () => {
  const told: string[] = [];
  using view = mounted(() => {
    const controller = createCalendar({
      defaultDate: "2026-05-15",
      onDateChange: (date) => told.push(date),
    });
    createEffect(controller.getDate, (date) => {
      if (date !== null && date > "2026-05-31") controller.setDate("2026-05-31");
    });
    return <Calendar controller={controller} nextLabel="Next month" />;
  });
  await userEvent.click(view.host.querySelector('[aria-label="Next month"]') as HTMLElement);
  await expect.poll(view.labels).toEqual(["May 2026"]);
  expect(told.at(-1)).toBe("2026-05-31");
});
