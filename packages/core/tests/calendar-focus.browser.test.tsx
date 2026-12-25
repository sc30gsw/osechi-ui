import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { Calendar } = await builtLibraries<LibraryExports>();

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  flush();
  return {
    focus: (name: string) =>
      host.querySelector<HTMLElement>(`button[aria-label="${name}"]`)?.focus(),
    focused: () => document.activeElement?.ariaLabel,
    press: (key: string, ctrlKey = false) => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, ctrlKey, bubbles: true, cancelable: true }),
      );
      flush();
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function calendarThatWaits() {
  const [date, setDate] = createSignal("2026-08-01");
  const asked: string[] = [];
  return {
    view: () => <Calendar date={date()} onDateChange={(next) => asked.push(next)} />,
    asked,
    show: (next: string) => {
      setDate(next);
      flush();
    },
  };
}

test("two keys before the app shows the first date keep the focus in the calendar at both dates", () => {
  const app = calendarThatWaits();
  using shown = mounted(app.view);
  shown.focus("31 August 2026");
  shown.press("ArrowDown", true);
  shown.press("ArrowUp", true);
  expect(app.asked).toEqual(["2027-08-01", "2025-08-01"]);

  app.show("2027-08-01");
  expect(shown.focused(), "the sixth week is still there").toBe("30 August 2027");
  app.show("2025-08-01");
  expect(shown.focused(), "the sixth week is gone").toBe("28 July 2025");
});

test("a page that the app turns after it refused a key leaves the focus where the user moved it", () => {
  const app = calendarThatWaits();
  using shown = mounted(app.view);
  shown.focus("31 August 2026");
  shown.press("ArrowUp", true);
  shown.press("ArrowUp");
  expect(shown.focused()).toBe("24 August 2026");

  app.show("2025-08-01");
  expect(shown.focused()).toBe("25 August 2025");
});

test("a level that the app gives on its own keeps the focus in the calendar, and takes none from elsewhere", () => {
  const [level, setLevel] = createSignal<"month" | "year">("month");
  using shown = mounted(() => <Calendar date="2026-08-01" level={level()} />);
  const give = (next: "month" | "year") => {
    setLevel(next);
    flush();
  };
  give("year");
  expect(document.activeElement).toBe(document.body);
  give("month");
  shown.focus("12 August 2026");
  give("year");
  expect(document.activeElement?.closest("table")).not.toBeNull();
});
