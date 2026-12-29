import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import { shown } from "#/tests/popover-pages.tsx";

const { createTimePicker, TimePicker, TimeValue } = await builtLibraries<LibraryExports>();

const names = {
  hoursInputLabel: "Hours",
  minutesInputLabel: "Minutes",
  secondsInputLabel: "Seconds",
  amPmInputLabel: "Day period",
};

const times = () =>
  [
    ...document.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      '[role="spinbutton"], [data-am-pm]',
    ),
  ].map(({ value }) => value);

const focused = () => document.activeElement?.getAttribute("aria-label");

function listener() {
  const told: string[] = [];
  return { told, onChange: (value: string) => void told.push(value) };
}

test("an app fills, reads and empties the fields from outside, and hears each time once", () => {
  const { told, onChange } = listener();
  const time = createTimePicker({ onChange, format: () => "12h" });
  using _ = shown(() => <TimePicker label="Start" {...names} controller={time} />);
  const button = document.createElement("button");
  document.body.append(button);
  button.focus();
  time.setHours(14);
  time.setMinutes(30);
  expect([time.getHours(), time.getMinutes(), time.getValue()], "no day period").toEqual([
    2,
    30,
    "",
  ]);
  time.setAmPm("pm");
  expect(time.getValue(), "before the page is drawn").toBe("14:30");
  flush();
  expect(times()).toEqual(["02", "30", "PM"]);
  expect(document.activeElement, "the setters leave the focus").toBe(button);
  button.remove();
  time.focus("amPm");
  expect(focused()).toBe("Day period");
  time.clear();
  flush();
  expect(times()).toEqual(["", "", ""]);
  expect([focused(), time.hasValue()]).toEqual(["Hours", false]);
  expect(told).toEqual(["14:30", ""]);
});

test("a picker shows the settings of its controller and ignores its own", () => {
  const own = listener();
  const outside = listener();
  const time = createTimePicker({
    defaultValue: "14:35:10",
    withSeconds: () => true,
    onChange: outside.onChange,
  });
  using _ = shown(() => (
    <TimePicker
      label="Start"
      {...names}
      controller={time}
      value="08:00"
      format="12h"
      onChange={own.onChange}
    />
  ));
  expect(times()).toEqual(["14", "35", "10"]);
  time.setSeconds(20);
  time.setAmPm("am");
  flush();
  expect(times()).toEqual(["14", "35", "20"]);
  expect([own.told, outside.told]).toEqual([[], ["14:35:20"]]);
});

test("clamp moves a whole time to the nearest limit, a time set just before it included", () => {
  const { told, onChange } = listener();
  const time = createTimePicker({ min: () => "10:00", max: () => "18:00", onChange });
  time.setHours(5);
  time.clamp();
  expect([time.getHours(), told], "a part of a time").toEqual([5, []]);
  time.setValue("20:15");
  time.clamp();
  expect(told).toEqual(["20:15", "18:00"]);
  time.setValue("noon");
  expect([time.getValue(), time.hasValue(), told.at(-1)], "no time").toEqual(["", false, ""]);
});

test("a duration passes the day and a time ends at 23:59", () => {
  expect(createTimePicker({ defaultValue: "30:15" }).getValue()).toBe("23:59");
  const length = createTimePicker({ defaultValue: "30:15", type: () => "duration" });
  expect(length.getValue()).toBe("30:15");
  expect(length.settings.format).toBe("24h");
});

test.each([
  ["{}", { am: "AM", pm: "PM" }],
  ['{ "am": "vorm." }', { am: "vorm.", pm: "PM" }],
])("the labels %s, read from JSON, leave out no half of the day", (written, labels) => {
  using page = shown(() => (
    <>
      <TimePicker
        label="Start"
        {...names}
        format="12h"
        defaultValue="13:20"
        amPmLabels={JSON.parse(written)}
      />
      <output>
        <TimeValue value="13:20" format="12h" amPmLabels={JSON.parse(written)} />
      </output>
    </>
  ));
  const options = [...document.querySelectorAll("[data-am-pm] option")];
  expect(options.map(({ textContent }) => textContent)).toEqual(
    expect.arrayContaining([labels.am, labels.pm]),
  );
  expect(page.host.querySelector("output")?.textContent).toBe("1:20 PM");
});

test("the controller follows the value of the app", () => {
  const [value, setValue] = createSignal("10:20");
  let time: ReturnType<typeof createTimePicker> | undefined;
  using _ = shown(() => {
    time = createTimePicker({ value });
    return <TimePicker label="Start" {...names} controller={time} />;
  });
  time?.setHours(11);
  flush();
  expect(times(), "the app keeps its value").toEqual(["11", "20"]);
  setValue("16:45");
  flush();
  expect(times()).toEqual(["16", "45"]);
  setValue("");
  flush();
  expect(times()).toEqual(["", ""]);
});

test("typing moves the focus inside its own picker while two pickers share a controller", () => {
  const time = createTimePicker({ onChange: () => {} });
  using _ = shown(() => (
    <>
      <TimePicker label="One" hoursInputLabel="H1" minutesInputLabel="M1" controller={time} />
      <TimePicker label="Two" hoursInputLabel="H2" minutesInputLabel="M2" controller={time} />
    </>
  ));
  const [hours] = document.querySelectorAll<HTMLInputElement>('[role="spinbutton"]');
  hours.focus();
  hours.value = "09";
  hours.dispatchEvent(new InputEvent("input", { bubbles: true }));
  flush();
  expect(focused()).toBe("M1");
  expect(times()).toEqual(["09", "", "09", ""]);
});

test("a setter keeps a number inside its field", () => {
  const { told, onChange } = listener();
  const time = createTimePicker({ defaultValue: "23:30", withSeconds: () => false, onChange });
  time.setHours(24);
  time.setMinutes(75);
  expect([time.getValue(), told]).toEqual(["23:59", ["23:30", "23:59"]]);
});
