import { type createComponent, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const {
  DatePicker,
  DatePickerInput,
  MonthPicker,
  MonthPickerInput,
  QuarterPicker,
  QuarterPickerInput,
  WeekPicker,
  WeekPickerInput,
  YearPicker,
  YearPickerInput,
} = await builtLibraries<LibraryExports>();

const open: (() => void)[] = [];

afterEach(() => {
  for (const close of open.splice(0)) close();
});

const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

async function mount(view: () => ReturnType<typeof createComponent>) {
  const host = document.createElement("div");
  document.body.append(host);
  const agent = await createAgent();
  const dispose = render(() => <AgentFields>{view()}</AgentFields>, host);
  open.push(() => {
    dispose();
    host.remove();
  });
  await expect.poll(() => host.childElementCount).toBeGreaterThan(0);
  await inTheNextTask();
  const act = async (ref: string, action: string, ...args: unknown[]) => {
    const { ok } = await agent.act({ steps: [{ ref, action, args }] });
    await inTheNextTask();
    return ok;
  };
  const pickers = () =>
    agent
      .snapshot()
      .filter(
        ({ component, offPage }) =>
          offPage !== true && (component === "calendar" || component === "date-picker"),
      );
  return {
    host,
    pickers,
    value: () => pickers()[0]?.value,
    fill: (label: string, value: unknown) => act(label, "setValue", value),
    clear: (label: string) => act(label, "clear"),
  };
}

const listener = () => {
  const told: unknown[] = [];
  return { told, onChange: (value: unknown) => void told.push(value) };
};

const pressed = (host: HTMLElement) =>
  Array.from(host.querySelectorAll('[aria-pressed="true"]'), (day) =>
    day.getAttribute("aria-label"),
  );

test("an agent finds a DatePicker by its name, picks a day, and the calendar turns to its month", async () => {
  const { told, onChange } = listener();
  const probe = await mount(() => (
    <DatePicker role="group" aria-label="Visit" defaultDate="2026-04-01" onChange={onChange} />
  ));
  expect(probe.pickers()).toHaveLength(1);
  expect(probe.pickers()[0]).toMatchObject({
    component: "calendar",
    label: "Visit",
    value: "",
    actions: ["setValue", "clear"],
  });
  expect(await probe.fill("Visit", "2026-06-12")).toBe(true);
  expect(probe.value()).toBe("2026-06-12");
  expect(pressed(probe.host)).toEqual(["12 June 2026"]);
  expect(await probe.fill("Visit", "2026-06-12")).toBe(true);
  expect(await probe.clear("Visit")).toBe(false);
  expect(told).toEqual(["2026-06-12"]);
});

test("an agent fills a picker input by its label while its calendar stays closed, and clears it", async () => {
  const { told, onChange } = listener();
  const probe = await mount(() => <DatePickerInput label="Visit" clearable onChange={onChange} />);
  expect(probe.pickers()).toHaveLength(1);
  expect(probe.pickers()[0]).toMatchObject({ component: "date-picker", value: "" });
  expect(await probe.fill("Visit", "2026-04-12")).toBe(true);
  expect(probe.host.textContent).toContain("April 12, 2026");
  expect(document.querySelector("[data-dates-dropdown]:popover-open")).toBeNull();
  expect(probe.value()).toBe("2026-04-12");
  expect(await probe.clear("Visit")).toBe(true);
  expect(probe.value()).toBe("");
  expect(told).toEqual(["2026-04-12", null]);
});

test("the calendar that an input opens does not tell of itself again", async () => {
  const probe = await mount(() => <DatePickerInput label="Visit" defaultValue="2026-04-12" />);
  await userEvent.click(probe.host.querySelector("button") as HTMLElement);
  await expect
    .poll(() => document.querySelector("[data-dates-dropdown]:popover-open"))
    .not.toBeNull();
  await inTheNextTask();
  expect(probe.pickers()).toHaveLength(1);
  expect(probe.value()).toBe("2026-04-12");
});

const periods = {
  WeekPicker: [WeekPicker, WeekPickerInput, "2026-04-15", "2026-04-13"],
  MonthPicker: [MonthPicker, MonthPickerInput, "2026-04", "2026-04-01"],
  QuarterPicker: [QuarterPicker, QuarterPickerInput, "2026-05-20", "2026-04-01"],
  YearPicker: [YearPicker, YearPickerInput, "2026", "2026-01-01"],
} as const;

test.each(Object.entries(periods))(
  "an agent picks with a %s and its input by a date of the period",
  async (_, [Picker, Input, asked, held]) => {
    const alone = await mount(() => <Picker role="group" aria-label="Plan" />);
    expect(await alone.fill("Plan", asked)).toBe(true);
    expect(alone.value()).toBe(held);
    for (const close of open.splice(0)) close();
    const input = await mount(() => <Input label="Plan" />);
    expect(await input.fill("Plan", asked)).toBe(true);
    expect(input.value()).toBe(held);
  },
);

test("an agent gives several dates and a range as a list", async () => {
  const several = listener();
  const range = listener();
  const probe = await mount(() => (
    <>
      <DatePickerInput label="Shifts" type="multiple" onChange={several.onChange} />
      <DatePickerInput label="Stay" type="range" onChange={range.onChange} />
    </>
  ));
  expect(await probe.fill("Shifts", ["2026-04-20", "2026-04-12"])).toBe(true);
  expect(await probe.fill("Stay", ["2026-04-20", "2026-04-12"])).toBe(true);
  expect(probe.pickers().map(({ value }) => value)).toEqual([
    ["2026-04-12", "2026-04-20"],
    ["2026-04-12", "2026-04-20"],
  ]);
  expect(several.told).toEqual([["2026-04-12", "2026-04-20"]]);
  expect(range.told).toEqual([["2026-04-12", "2026-04-20"]]);
  expect(await probe.fill("Stay", ["2026-04-20"])).toBe(false);
  expect(await probe.fill("Stay", ["2026-04-20", "2026-04-20"])).toBe(false);
  expect(await probe.clear("Shifts")).toBe(true);
  expect(probe.pickers()[0]?.value).toEqual([]);
});

test("an agent is told that a day no person could pick did not go in", async () => {
  const { told, onChange } = listener();
  const limits = {
    defaultValue: "2026-04-12",
    excludeDate: (date: string) => date === "2026-04-15",
    getDayProps: (date: string) => (date === "2026-04-16" ? { disabled: true } : {}),
    maxDate: "2026-04-20",
    minDate: "2026-04-10",
    onChange,
  };
  const probe = await mount(() => (
    <>
      <DatePicker role="group" aria-label="Visit" {...limits} />
      <DatePickerInput label="Arrival" {...limits} />
    </>
  ));
  for (const label of ["Visit", "Arrival"]) {
    for (const asked of [
      "soon",
      "2026-04",
      "2026-02-30",
      "2026-04-09",
      "2026-04-21",
      "2026-04-15",
      "2026-04-16",
      ["2026-04-12", "2026-04-13"],
      12,
    ]) {
      expect(await probe.fill(label, asked), `${label} ${String(asked)}`).toBe(false);
    }
  }
  expect(probe.pickers().map(({ value }) => value)).toEqual(["2026-04-12", "2026-04-12"]);
  expect(told).toEqual([]);
});

test("an agent cannot change a picker that is off, or a date that the app keeps", async () => {
  const [isOff, setIsOff] = createSignal(true);
  const probe = await mount(() => (
    <>
      <fieldset disabled={isOff()}>
        <DatePicker role="group" aria-label="Visit" />
        <DatePickerInput label="Arrival" />
      </fieldset>
      <DatePickerInput label="Read" readOnly />
      <DatePickerInput label="Off" disabled />
      <DatePickerInput label="Kept" value="2026-04-12" />
    </>
  ));
  for (const label of ["Visit", "Arrival", "Read", "Off", "Kept"]) {
    expect(await probe.fill(label, "2026-04-13"), label).toBe(false);
  }
  setIsOff(false);
  flush();
  for (const label of ["Visit", "Arrival"]) {
    expect(await probe.fill(label, "2026-04-13"), label).toBe(true);
  }
});

test.each(["by the picker", "by the app"] as const)(
  "an agent is told that a date went in while the load it starts goes on, held %s",
  async (holder) => {
    let load = Promise.withResolvers<void>();
    const endsWith = async (day: string) => {
      const output = () => probe.host.querySelector("output")?.textContent;
      expect(output()).not.toBe(day);
      load.resolve();
      await expect.poll(output).toBe(day);
      load = Promise.withResolvers<void>();
    };
    const probe = await mount(() => {
      const [day, setDay] = createSignal<string | null>(null);
      const visits = createMemo(async () => {
        const asked = day();
        if (asked !== null) await load.promise;
        return asked ?? "none";
      });
      const held = () => (holder === "by the app" ? day() : undefined);
      return (
        <>
          <DatePicker
            role="group"
            aria-label="Visit"
            value={held()}
            onChange={(next) => setDay(next)}
          />
          <DatePickerInput label="Arrival" value={held()} onChange={(next) => setDay(next)} />
          <Loading fallback="loading">
            <output>{visits()}</output>
          </Loading>
        </>
      );
    });
    expect(await probe.fill("Visit", "2026-04-12")).toBe(true);
    await endsWith("2026-04-12");
    expect(await probe.fill("Arrival", "2026-04-13")).toBe(true);
    await endsWith("2026-04-13");
  },
);

test("an agent fills an input and a calendar that the app turns on later", async () => {
  const [isOff, setIsOff] = createSignal(true);
  const probe = await mount(() => (
    <>
      <DatePickerInput label="Arrival" disabled={isOff()} />
      <fieldset disabled={isOff()}>
        <DatePicker role="group" aria-label="Visit" />
      </fieldset>
    </>
  ));
  setIsOff(false);
  flush();
  await inTheNextTask();
  for (const label of ["Arrival", "Visit"]) {
    expect(await probe.fill(label, "2026-04-13"), label).toBe(true);
  }
});

test("an agent adds to several dates beside one that is off now, and cannot take that one back", async () => {
  const probe = await mount(() => (
    <>
      <DatePicker
        role="group"
        aria-label="Shifts"
        type="multiple"
        defaultValue={["2026-04-01"]}
        minDate="2026-04-10"
      />
      <DatePickerInput
        label="Days"
        type="multiple"
        defaultValue={["2026-04-01"]}
        minDate="2026-04-10"
        clearable
      />
    </>
  ));
  const both = ["2026-04-01", "2026-04-20"];
  for (const label of ["Shifts", "Days"]) {
    expect(await probe.fill(label, both), label).toBe(true);
    expect(await probe.fill(label, ["2026-04-20"]), label).toBe(false);
  }
  expect(await probe.clear("Shifts")).toBe(false);
  expect(probe.pickers().map(({ value }) => value)).toEqual([both, both]);
  expect(await probe.clear("Days")).toBe(true);
});

test("an agent asks for the date that is held already, off or not, and empties a range", async () => {
  const probe = await mount(() => (
    <>
      <DatePicker role="group" aria-label="Visit" value="2026-04-01" minDate="2026-04-10" />
      <DatePicker
        role="group"
        aria-label="Stay"
        type="range"
        defaultValue={["2026-04-12", "2026-04-20"]}
      />
    </>
  ));
  expect(await probe.fill("Visit", "2026-04-01")).toBe(true);
  expect(await probe.clear("Stay")).toBe(true);
  expect(probe.pickers().map(({ value }) => value)).toEqual(["2026-04-01", []]);
});

test("an agent cannot fill an input whose calendar cannot open", async () => {
  const probe = await mount(() => (
    <DatePickerInput label="Visit" popoverProps={{ disabled: true }} />
  ));
  expect(await probe.fill("Visit", "2026-04-12")).toBe(false);
});

test("an agent adds a month beside one that is off now and held by a day inside it", async () => {
  const probe = await mount(() => (
    <MonthPicker
      role="group"
      aria-label="Bills"
      type="multiple"
      defaultValue={["2026-04-15"]}
      minDate="2026-05-01"
    />
  ));
  expect(await probe.fill("Bills", ["2026-04-15", "2026-06"])).toBe(true);
  expect(probe.value()).toEqual(["2026-04-15", "2026-06-01"]);
});

test("an agent keeps a quarter that is held by a day inside it", async () => {
  const probe = await mount(() => (
    <QuarterPicker role="group" aria-label="Plan" type="multiple" defaultValue={["2026-05-20"]} />
  ));
  expect(await probe.fill("Plan", ["2026-05-20", "2026-10-01"])).toBe(true);
  expect(probe.value()).toEqual(["2026-05-20", "2026-10-01"]);
});

test("an agent is told that a range held inside one month is there", async () => {
  const probe = await mount(() => (
    <MonthPicker
      role="group"
      aria-label="Bills"
      type="range"
      defaultValue={["2026-04-01", "2026-04-30"]}
    />
  ));
  expect(await probe.fill("Bills", ["2026-04-01", "2026-04-30"])).toBe(true);
  expect(probe.value()).toEqual(["2026-04-01", "2026-04-30"]);
});
