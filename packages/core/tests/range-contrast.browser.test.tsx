import { type JSX, render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { palettes } from "#/src/color-table.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import { contrast, painted } from "../../../tests/support/painted-contrast.ts";

const { Day, PickerControl, WeekPicker } = await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

function darkHost(ground: string): HTMLElement {
  const host = document.createElement("div");
  host.dataset["osechiColorScheme"] = "dark";
  host.style.backgroundColor = `var(--osechi-color-${ground})`;
  document.body.append(host);
  return host;
}

function mounted(host: HTMLElement, view: () => JSX.Element): () => void {
  const dispose = render(view, host);
  flush();
  return () => {
    dispose();
    host.remove();
  };
}

const between: readonly (readonly [name: string, view: () => JSX.Element])[] = [
  ["day", () => <Day date="2026-03-11" inRange />],
  ["weekend day", () => <Day date="2026-03-14" inRange weekend />],
  ["day outside the month", () => <Day date="2026-04-01" inRange outside />],
  ["month", () => <PickerControl inRange>March</PickerControl>],
];

const grounds = [
  ["body", 1.5],
  ["overlay", 1.3],
] as const;

test.each(
  palettes.flatMap((palette) =>
    grounds.map(([ground, plain]) => [palette, ground, plain] as const),
  ),
)(
  "in the dark scheme with %s as the primary colour, what is between the ends of a range stands out on the %s, and its text stays readable",
  (palette, ground, plain) => {
    const host = darkHost(ground);
    onTestFinished(
      mounted(host, () => (
        <div style={{ "--osechi-color-primary-6": `var(--osechi-color-${palette}-6)` }}>
          <For each={between}>{([, view]) => view()}</For>
        </div>
      )),
    );
    const page = getComputedStyle(host).backgroundColor;
    const controls = [...host.querySelectorAll("button")];

    expect(controls).toHaveLength(between.length);
    for (const [index, control] of controls.entries()) {
      const { backgroundColor, color } = getComputedStyle(control);
      const fill = painted(page, backgroundColor);
      const name = between[index]?.[0];
      expect(contrast(fill, painted(page)), `the fill of a ${name}`).toBeGreaterThanOrEqual(plain);
      expect(contrast(painted(color), fill), `the text of a ${name}`).toBeGreaterThanOrEqual(4.5);
    }
  },
);

test.each(grounds)(
  "in the dark scheme the weeks between the ends of a range stand out on the %s, and their text stays readable",
  (ground, plain) => {
    const host = darkHost(ground);
    onTestFinished(
      mounted(host, () => (
        <WeekPicker
          type="range"
          defaultDate="2026-03-01"
          defaultValue={["2026-03-02", "2026-03-30"]}
        />
      )),
    );
    const page = getComputedStyle(host).backgroundColor;
    const cells = [...host.querySelectorAll('[data-week="in-range"]')];

    expect(cells).toHaveLength(3 * 8);
    for (const cell of cells) {
      const text = cell.querySelector("button") ?? cell;
      const fill = painted(
        page,
        getComputedStyle(cell).backgroundColor,
        getComputedStyle(text).backgroundColor,
      );
      const name = text.textContent;
      expect(contrast(fill, painted(page)), `the fill of ${name}`).toBeGreaterThanOrEqual(plain);
      expect(
        contrast(painted(getComputedStyle(text).color), fill),
        `the text of ${name}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  },
);
