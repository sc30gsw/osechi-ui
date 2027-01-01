import { expect, test } from "vite-plus/test";
import { withDropdownRoom } from "#/src/internal-dropdown-room.ts";

type Size = Parameters<typeof withDropdownRoom>[0];

function placedWith(given: Size) {
  const written: Record<string, string> = {};
  const style = {
    setProperty: (name: string, value: string) => {
      written[name] = value;
    },
  };
  const size = withDropdownRoom(given).size;
  const settings = typeof size === "object" ? size : {};
  const box = { x: 0, y: 0, width: 0, height: 0 };
  settings.apply?.({
    availableWidth: 320,
    availableHeight: 200,
    placement: "bottom",
    rects: { reference: box, floating: box },
    elements: {
      reference: {} as HTMLElement,
      floating: { style } as unknown as HTMLElement,
    },
  });
  return { padding: settings.padding, written };
}

const room = { "--dates-dropdown-room": "200px" };

test("the dropdown is told the height it has, 8 pixels from the edge of the page", () => {
  expect(placedWith(undefined)).toEqual({ padding: 8, written: room });
});

test("a size of the app also bounds the dropdown, with the padding it names", () => {
  expect(placedWith({ size: { padding: 20 } })).toEqual({
    padding: 20,
    written: { ...room, "max-width": "320px", "max-height": "200px" },
  });
});

test("a size with its own apply writes nothing of ours but the height", () => {
  const heights: number[] = [];
  const given = {
    size: { apply: (at: { availableHeight: number }) => heights.push(at.availableHeight) },
  };
  expect(placedWith(given).written).toEqual(room);
  expect(heights).toEqual([200]);
});

test("a size of false and the other middlewares stay as they are given", () => {
  expect(withDropdownRoom({ size: false, flip: false })).toEqual({ size: false, flip: false });
  expect(withDropdownRoom({ inline: true }).inline).toBe(true);
});
