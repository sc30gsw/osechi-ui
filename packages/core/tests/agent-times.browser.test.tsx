import { type createComponent, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { createTimePicker, TimeGrid, TimePicker } = await builtLibraries<LibraryExports>();

const open: (() => void)[] = [];

afterEach(() => {
  for (const close of open.splice(0)) close();
});

const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

const isDropdown = ({ component }: { readonly component: string }) => component === "popover";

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
  const entries = () =>
    agent.snapshot().flatMap((each) => (each.offPage === true || isDropdown(each) ? [] : [each]));
  return {
    host,
    entries,
    seen: (label: string) => entries().find((each) => each.label === label),
    fill: (label: string, value: unknown) => act(label, "setValue", value),
    clear: (label: string) => act(label, "clear"),
  };
}

const fields = (host: HTMLElement) =>
  Array.from(
    host.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      '[role="spinbutton"], [data-am-pm]',
    ),
    ({ value }) => value,
  );

const listener = () => {
  const told: (string | null)[] = [];
  return { told, onChange: (value: string | null) => void told.push(value) };
};

test("an agent finds the fields of a TimePicker by its label, fills them and clears them", async () => {
  const { told, onChange } = listener();
  const probe = await mount(() => <TimePicker label="Start" onChange={onChange} />);
  expect(probe.entries()).toHaveLength(1);
  expect(probe.seen("Start")).toMatchObject({
    component: "time-picker",
    value: "",
    actions: ["setValue", "clear"],
  });
  expect(await probe.fill("Start", "9:05")).toBe(true);
  expect(probe.seen("Start")).toMatchObject({ value: "09:05" });
  expect(fields(probe.host)).toEqual(["09", "05"]);
  expect(await probe.fill("Start", "09:05")).toBe(true);
  expect(await probe.clear("Start")).toBe(true);
  expect(probe.seen("Start")).toMatchObject({ value: "" });
  expect(told).toEqual(["09:05", ""]);
});

test("an agent fills a TimePicker on the 12-hour clock, with seconds, and a length of time", async () => {
  const probe = await mount(() => (
    <>
      <TimePicker label="Half" format="12h" />
      <TimePicker label="Exact" withSeconds />
      <TimePicker label="Length" type="duration" />
    </>
  ));
  for (const [label, asked, value] of [
    ["Length", "9:05", "09:05"],
    ["Length", "9:05", "09:05"],
    ["Half", "2:30 PM", "14:30"],
    ["Half", "14:30:00", "14:30"],
    ["Half", "00:10", "00:10"],
    ["Exact", "14:30", "14:30:00"],
    ["Exact", "2:30 PM", "14:30:00"],
    ["Exact", "14:30:15", "14:30:15"],
    ["Length", "36:20", "36:20"],
  ] as const) {
    expect(await probe.fill(label, asked), asked).toBe(true);
    expect(probe.seen(label), asked).toMatchObject({ value });
  }
});

test("an agent is told that a text that is no time, or a time outside the limits, did not go in", async () => {
  const { told, onChange } = listener();
  const probe = await mount(() => (
    <TimePicker label="Start" defaultValue="12:00" min="10:00" max="18:00" onChange={onChange} />
  ));
  for (const asked of ["noon", "25:00", "12:75", "09:59", "18:01", "12"]) {
    expect(await probe.fill("Start", asked), asked).toBe(false);
  }
  expect(probe.seen("Start")).toMatchObject({ value: "12:00" });
  expect(told).toEqual([]);
  expect(await probe.fill("Start", "18:00")).toBe(true);
});

test("an agent cannot fill a TimePicker that is off, read-only, or in a disabled fieldset", async () => {
  const [setting, setSetting] = createSignal<object>({});
  const [isOff, setIsOff] = createSignal(false);
  const probe = await mount(() => (
    <fieldset disabled={isOff()}>
      <TimePicker label="Start" defaultValue="12:00" {...setting()} />
    </fieldset>
  ));
  for (const held of [{ disabled: true }, { readOnly: true }]) {
    setSetting(held);
    flush();
    expect(await probe.fill("Start", "13:00"), JSON.stringify(held)).toBe(false);
  }
  setSetting({});
  setIsOff(true);
  flush();
  expect(await probe.fill("Start", "13:00")).toBe(false);
  expect(probe.seen("Start")).toMatchObject({ value: "12:00" });
});

test("an agent sees the time that the fields show while the app keeps another", async () => {
  const { told, onChange } = listener();
  const probe = await mount(() => <TimePicker label="Start" value="12:00" onChange={onChange} />);
  expect(await probe.fill("Start", "13:00")).toBe(true);
  expect(fields(probe.host)).toEqual(["13", "00"]);
  expect(probe.seen("Start")).toMatchObject({ value: "13:00" });
  expect(told).toEqual(["13:00"]);
});

test("an agent sees and fills a TimePicker that an app moves by a controller", async () => {
  const time = createTimePicker({ defaultValue: "08:00" });
  const probe = await mount(() => <TimePicker label="Start" controller={time} />);
  expect(probe.seen("Start")).toMatchObject({ value: "08:00" });
  time.setHours(10);
  flush();
  await inTheNextTask();
  expect(probe.seen("Start")).toMatchObject({ value: "10:00" });
  expect(await probe.fill("Start", "11:15")).toBe(true);
  expect(time.getValue()).toBe("11:15");
});

test("an agent empties a TimePicker that holds only its hours", async () => {
  const time = createTimePicker({});
  const probe = await mount(() => <TimePicker label="Start" controller={time} />);
  for (const empty of [() => probe.clear("Start"), () => probe.fill("Start", "")]) {
    time.setHours(9);
    flush();
    expect(fields(probe.host)).toEqual(["09", ""]);
    expect(await empty()).toBe(true);
    expect(fields(probe.host)).toEqual(["", ""]);
  }
});

test("an agent reads the times of a TimeGrid and chooses one by its value or its label", async () => {
  const { told, onChange } = listener();
  const probe = await mount(() => (
    <TimeGrid
      role="group"
      aria-label="Visit"
      data={["10:00", "10:30", "14:00"]}
      defaultValue="10:30:00"
      disableTime={["10:00"]}
      format="12h"
      onChange={onChange}
    />
  ));
  expect(probe.seen("Visit")).toMatchObject({
    component: "time-grid",
    value: "10:30",
    actions: ["setValue", "clear"],
    items: [
      { value: "10:00", label: "10:00 AM" },
      { value: "10:30", label: "10:30 AM" },
      { value: "14:00", label: "2:00 PM" },
    ],
  });
  expect(await probe.fill("Visit", "10:30")).toBe(true);
  expect(await probe.fill("Visit", "10:00")).toBe(false);
  expect(await probe.fill("Visit", "11:00")).toBe(false);
  expect(await probe.fill("Visit", "2:00 PM")).toBe(true);
  expect(probe.seen("Visit")).toMatchObject({ value: "14:00" });
  expect(await probe.clear("Visit")).toBe(false);
  expect(told).toEqual(["14:00"]);
});

test("an agent clears a TimeGrid with allowDeselect, and is told when the app keeps the time", async () => {
  const [held, setHeld] = createSignal<string | undefined>();
  const probe = await mount(() => (
    <TimeGrid
      role="group"
      aria-label="Visit"
      data={["10:00", "10:30"]}
      defaultValue="10:00"
      value={held()}
      allowDeselect
    />
  ));
  expect(await probe.clear("Visit")).toBe(true);
  expect(probe.seen("Visit")).toMatchObject({ value: "" });
  expect(await probe.clear("Visit")).toBe(true);
  setHeld("10:30");
  flush();
  expect(await probe.fill("Visit", "10:00")).toBe(false);
  expect(await probe.clear("Visit")).toBe(false);
  expect(probe.seen("Visit")).toMatchObject({ value: "10:30" });
});
