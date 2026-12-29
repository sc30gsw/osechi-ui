import type { TimePickerProps } from "../../dates/src/index.ts";
import { createMemo, createSignal, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import { shown } from "#/tests/popover-pages.tsx";

const { TimePicker } = await builtLibraries<LibraryExports>();

function readFrom(asked: () => string) {
  let land: (text: string) => void = () => {};
  const read = createMemo(() =>
    asked() === "nothing"
      ? "nothing"
      : new Promise<string>((resolve) => {
          land = resolve;
        }),
  );
  return { read, land: (text: string) => land(text) };
}

const fields = () => [
  ...document.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
    '[role="spinbutton"], [data-am-pm]',
  ),
];
const times = () => fields().map(({ value }) => value);
const told = () => document.querySelector<HTMLInputElement>('input[type="hidden"]')?.value;
const pageText = () => document.querySelector("p")?.textContent;

test("a time moved to min as the focus leaves shows while the read that onChange starts goes on", async () => {
  let land: (text: string) => void = () => {};
  using _ = shown(() => {
    const [asked, ask] = createSignal("nothing");
    const reading = readFrom(asked);
    land = reading.land;
    return (
      <>
        <TimePicker label="Start" defaultValue="08:30" min="10:00" onChange={ask} />
        <Loading fallback="Reading">
          <p>{reading.read()}</p>
        </Loading>
      </>
    );
  });
  fields()[0].focus();
  fields()[0].blur();
  await expect.poll(times).toEqual(["10", "00"]);
  expect(pageText()).not.toBe("landed");
  land("landed");
  await expect.poll(pageText).toBe("landed");
  expect(times()).toEqual(["10", "00"]);
});

type Written = Pick<TimePickerProps, "amPmLabels" | "defaultValue" | "format">;

function whileReading(before: Written, after: Written) {
  let land: (text: string) => void = () => {};
  let change: () => void = () => {};
  const page = shown(() => {
    const [asked, ask] = createSignal("nothing");
    const [written, setWritten] = createSignal(before);
    const reading = readFrom(asked);
    land = reading.land;
    change = () => {
      setWritten(after);
      ask("the texts");
    };
    return (
      <>
        <TimePicker
          label="Start"
          defaultValue={before.defaultValue}
          format={written().format}
          amPmLabels={written().amPmLabels}
        />
        <p>{reading.read()}</p>
      </>
    );
  });
  return {
    change: async () => {
      change();
      await new Promise((resolve) => setTimeout(resolve));
    },
    land: async () => {
      land("landed");
      await expect.poll(pageText).toBe("landed");
    },
    [Symbol.dispose]: () => page[Symbol.dispose](),
  };
}

function typeIn(at: number, text: string): void {
  const field = fields()[at];
  field.focus();
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true }));
}

function emptyOne(at: number): void {
  const field = fields()[at];
  field.focus();
  field.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
}

function choose(period: string): void {
  const select = fields().at(-1) as HTMLSelectElement;
  select.value = period;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

test("an edit keeps the afternoon while a new format waits for a read", async () => {
  using page = whileReading({ defaultValue: "18:30", format: "24h" }, { format: "12h" });
  await page.change();
  typeIn(1, "45");
  expect(told(), "during the read").toBe("18:45");
  await page.land();
  await expect.poll(times).toEqual(["06", "45", "PM"]);
  expect(told(), "after it").toBe("18:45");
});

test("a time without a day period gets none while a new format waits for a read", async () => {
  using page = whileReading({ format: "12h" }, { format: "24h" });
  typeIn(0, "6");
  typeIn(1, "30");
  await page.change();
  expect([...times(), told()], "during the read").toEqual(["06", "30", "", ""]);
  await page.land();
  await expect.poll(times).toEqual(["06", "30"]);
});

test("a day period chosen before the hours stays while a new format waits for a read", async () => {
  using page = whileReading({ format: "12h" }, { format: "24h" });
  typeIn(1, "30");
  choose("PM");
  await page.change();
  expect(times(), "during the read").toEqual(["", "30", "PM"]);
  typeIn(0, "6");
  await page.land();
  await expect.poll(times).toEqual(["18", "30"]);
});

test("a day period keeps its choice while new labels wait for a read", async () => {
  const amPmLabels = { am: "before noon", pm: "after noon" };
  using page = whileReading(
    { defaultValue: "18:30", format: "12h" },
    { format: "12h", amPmLabels },
  );
  await page.change();
  typeIn(1, "45");
  expect([...times(), told()], "during the read").toEqual(["06", "45", "PM", "18:45"]);
  await page.land();
  await expect.poll(times).toEqual(["06", "45", "after noon"]);
  expect(told(), "after it").toBe("18:45");
});

test("every edit shows while the reads that onChange starts go on", async () => {
  using _ = shown(() => {
    const [asked, ask] = createSignal("nothing");
    const reading = readFrom(asked);
    return (
      <>
        <TimePicker label="Start" defaultValue="09:30" onChange={ask} />
        <Loading fallback="Reading">
          <p>{reading.read()}</p>
        </Loading>
      </>
    );
  });
  for (const minutes of ["41", "42", "43", "44", "45"]) {
    typeIn(1, minutes);
    expect([...times(), told()], minutes).toEqual(["09", minutes, `09:${minutes}`]);
  }
});

test("an app empties a time that a new format completed", async () => {
  const [value, setValue] = createSignal<string>();
  const [format, setFormat] = createSignal<"12h" | "24h">("12h");
  using _ = shown(() => <TimePicker label="Start" value={value()} format={format()} />);
  typeIn(0, "6");
  typeIn(1, "30");
  setFormat("24h");
  await expect.poll(told).toBe("06:30");
  setValue("");
  await expect.poll(times).toEqual(["", ""]);
  expect(told()).toBe("");
});

test("an app empties a time that is complete again once the seconds are gone", async () => {
  const [value, setValue] = createSignal("09:00:30");
  const [withSeconds, setWithSeconds] = createSignal(true);
  using _ = shown(() => <TimePicker label="Start" value={value()} withSeconds={withSeconds()} />);
  emptyOne(2);
  await expect.poll(told).toBe("");
  setWithSeconds(false);
  await expect.poll(told).toBe("09:00");
  setValue("");
  await expect.poll(times).toEqual(["", ""]);
});

test("an app sets a time that it refused before the seconds came", async () => {
  const [value, setValue] = createSignal("09:00");
  const [withSeconds, setWithSeconds] = createSignal(false);
  using _ = shown(() => <TimePicker label="Start" value={value()} withSeconds={withSeconds()} />);
  typeIn(0, "10");
  setWithSeconds(true);
  await expect.poll(() => times().length).toBe(3);
  emptyOne(1);
  setValue("10:00");
  await expect.poll(() => times().slice(0, 2)).toEqual(["10", "00"]);
});

test("an app sets a time that it refused before an edit which only a later setting completes", async () => {
  const [value, setValue] = createSignal("09:00");
  const [withSeconds, setWithSeconds] = createSignal(false);
  using _ = shown(() => <TimePicker label="Start" value={value()} withSeconds={withSeconds()} />);
  typeIn(0, "10");
  setWithSeconds(true);
  await expect.poll(() => times().length).toBe(3);
  typeIn(1, "45");
  setWithSeconds(false);
  await expect.poll(told).toBe("10:45");
  setValue("10:00");
  await expect.poll(times).toEqual(["10", "00"]);
});
