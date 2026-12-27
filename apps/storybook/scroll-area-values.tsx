import type { ScrollAreaProps } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import { expect, userEvent, waitFor } from "storybook/test";
import { viewportOf } from "#/scroll-area-plays.ts";

type Area = (props: ScrollAreaProps & { readonly "data-testid": string }) => JSX.Element;

type Valued =
  | "type"
  | "scrollbars"
  | "offsetScrollbars"
  | "scrollFade"
  | "verticalScrollbarPosition";

type ValuesOf<Name extends Valued> = readonly NonNullable<ScrollAreaProps[Name]>[];

const idOf = (value: unknown) => `with ${String(value)}`;

function areaWith(canvas: HTMLElement, value: unknown): HTMLElement {
  const area = canvas.querySelector<HTMLElement>(`[data-testid="${idOf(value)}"]`);
  if (area === null) throw new Error(`The story has no area ${idOf(value)}.`);
  return area;
}

function barsOf(area: HTMLElement): readonly HTMLElement[] {
  return [...area.querySelectorAll<HTMLElement>(".osechi-ScrollArea-scrollbar")].filter(
    (bar) => getComputedStyle(bar).display !== "none",
  );
}

const drawnIn = (area: HTMLElement) =>
  barsOf(area).map(({ dataset }) => (dataset.orientation === "vertical" ? "down" : "across"));

const shownIn = (area: HTMLElement) =>
  barsOf(area)
    .filter((bar) => bar.hasAttribute("data-visible"))
    .map(({ dataset }) => (dataset.orientation === "vertical" ? "down" : "across"));

async function measured(canvas: HTMLElement): Promise<void> {
  const viewports = canvas.querySelectorAll<HTMLElement>(".osechi-ScrollArea-viewport");
  await waitFor(() =>
    expect([...viewports].filter(({ tabIndex }) => tabIndex !== 0)).toHaveLength(0),
  );
}

function eachValue<Name extends Valued>(
  Drawn: Area,
  name: Name,
  values: ValuesOf<Name>,
  width: number,
  check: (areaOf: (value: ValuesOf<Name>[number]) => HTMLElement) => Promise<void>,
) {
  return {
    render: (args: ScrollAreaProps) => (
      <div style={{ display: "grid", gap: "16px" }}>
        <For each={values}>
          {(value) => (
            <Drawn {...args} {...{ [name]: value }} scrollHideDelay={0} data-testid={idOf(value)}>
              <div style={{ width: `${width}px`, height: "400px" }}>
                {name}: {String(value)}
              </div>
            </Drawn>
          )}
        </For>
      </div>
    ),
    play: async ({ canvasElement }: { readonly canvasElement: HTMLElement }) => {
      await measured(canvasElement);
      await check((value) => areaWith(canvasElement, value));
    },
  };
}

const narrow = 100;
const wide = 400;

export const everyType = (Drawn: Area) =>
  eachValue(
    Drawn,
    "type",
    ["hover", "auto", "always", "scroll", "never"],
    narrow,
    async (areaOf) => {
      await waitFor(() => expect(shownIn(areaOf("always"))).toEqual(["across", "down"]));
      await waitFor(() => expect(shownIn(areaOf("auto"))).toEqual(["down"]));
      await expect(drawnIn(areaOf("never"))).toEqual([]);
      for (const [type, over, scrolled] of [
        ["hover", ["down"], ["down"]],
        ["scroll", [], ["down"]],
        ["never", [], []],
      ] as const) {
        const area = areaOf(type);
        await waitFor(() => expect(shownIn(area), `${type} at rest`).toEqual([]));
        await userEvent.hover(viewportOf(area));
        await waitFor(() => expect(shownIn(area), `${type} under the pointer`).toEqual(over));
        viewportOf(area).scrollTo({ top: 100 });
        await waitFor(() => expect(shownIn(area), `${type} as it scrolls`).toEqual(scrolled));
        await userEvent.unhover(viewportOf(area));
        await waitFor(() => expect(shownIn(area), `${type} at rest again`).toEqual([]));
      }
    },
  );

export const everyScrollbars = (Drawn: Area) =>
  eachValue(Drawn, "scrollbars", ["xy", "x", "y", false], wide, async (areaOf) => {
    await expect(drawnIn(areaOf("xy"))).toEqual(["across", "down"]);
    await expect(drawnIn(areaOf("x"))).toEqual(["across"]);
    await expect(drawnIn(areaOf("y"))).toEqual(["down"]);
    await expect(drawnIn(areaOf(false))).toEqual([]);
  });

export const everyOffsetScrollbars = (Drawn: Area) =>
  eachValue(
    Drawn,
    "offsetScrollbars",
    [true, "x", "y", "present", false],
    narrow,
    async (areaOf) => {
      const room = (value: ValuesOf<"offsetScrollbars">[number]) => {
        const { paddingRight, paddingBottom } = getComputedStyle(viewportOf(areaOf(value)));
        return [paddingRight, paddingBottom, drawnIn(areaOf(value)).length];
      };
      await expect(room(true)).toEqual(["12px", "12px", 2]);
      await expect(room("x")).toEqual(["0px", "12px", 2]);
      await expect(room("y")).toEqual(["12px", "0px", 2]);
      await waitFor(() => expect(room("present")).toEqual(["12px", "0px", 1]));
      await expect(room(false)).toEqual(["0px", "0px", 2]);
    },
  );

export const everyScrollFade = (Drawn: Area) =>
  eachValue(Drawn, "scrollFade", [true, "x", "y", false], wide, async (areaOf) => {
    for (const [fade, edges] of [
      [true, ["bottom", "right"]],
      ["x", ["right"]],
      ["y", ["bottom"]],
      [false, []],
    ] as const) {
      const faded = () =>
        ["top", "bottom", "left", "right"].filter((edge) =>
          viewportOf(areaOf(fade)).hasAttribute(`data-fade-${edge}`),
        );
      await waitFor(() => expect(faded(), `${fade}`).toEqual(edges));
    }
  });

export const everyVerticalScrollbarPosition = (Drawn: Area) =>
  eachValue(Drawn, "verticalScrollbarPosition", ["left", "right"], wide, async (areaOf) => {
    for (const side of ["left", "right"] as const) {
      const area = areaOf(side);
      const bar = barsOf(area).find(({ dataset }) => dataset.orientation === "vertical");
      await expect(bar?.getBoundingClientRect()[side]).toBe(area.getBoundingClientRect()[side]);
    }
  });
