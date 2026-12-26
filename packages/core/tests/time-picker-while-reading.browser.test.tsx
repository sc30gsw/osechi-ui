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

test("an edit keeps the afternoon while a new format waits for a read", async () => {
  let land: (text: string) => void = () => {};
  let change: () => void = () => {};
  using _ = shown(() => {
    const [asked, ask] = createSignal("nothing");
    const [format, setFormat] = createSignal<"12h" | "24h">("24h");
    const reading = readFrom(asked);
    land = reading.land;
    change = () => {
      setFormat("12h");
      ask("the texts");
    };
    return (
      <>
        <TimePicker label="Start" defaultValue="18:30" format={format()} />
        <p>{reading.read()}</p>
      </>
    );
  });
  await expect.poll(times).toEqual(["18", "30"]);
  change();
  await new Promise((resolve) => setTimeout(resolve));
  fields()[1].focus();
  fields()[1].value = "45";
  fields()[1].dispatchEvent(new InputEvent("input", { bubbles: true }));
  expect(told(), "during the read").toBe("18:45");
  land("landed");
  await expect.poll(pageText).toBe("landed");
  await expect.poll(times).toEqual(["06", "45", "PM"]);
  expect(told(), "after it").toBe("18:45");
});
