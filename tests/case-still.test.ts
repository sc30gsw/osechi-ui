import { expect, test } from "vite-plus/test";
import { type Box, stillLayout } from "#/apps/playground/tests/support/case-still.ts";
import { refuseUnreadable } from "#/apps/playground/tests/support/japanese-captions.ts";
import { caseImageOf, caseStillLabel } from "#/scripts/case-stills.ts";

const page = {
  width: 1280,
  height: 720,
  caption: { x: 0, y: 0, width: 400, height: 76 },
  content: [],
};

function apart(one: Box, other: Box): boolean {
  return (
    one.x + one.width <= other.x ||
    other.x + other.width <= one.x ||
    one.y + one.height <= other.y ||
    other.y + other.height <= one.y
  );
}

test("a part keeps its number in every still of a case, also in one where an earlier part is not on the page", () => {
  const field = { x: 20, y: 200, width: 200, height: 40 };
  const list = { x: 20, y: 250, width: 200, height: 120 };
  const numbers = (parts: readonly (Box | null)[]) =>
    stillLayout(parts, page).framed.map(({ number }) => number);

  expect(numbers([field, null])).toEqual([1]);
  expect(numbers([null, list])).toEqual([2]);
  expect(numbers([field, list])).toEqual([1, 2]);
});

test("a number covers no framed part, no other number and no caption while the page has room beside its frame, and the still shows every frame", () => {
  const row = [0, 1, 2].map((at) => ({ x: 8 + at * 70, y: 270, width: 16, height: 16 }));
  const { framed, shown } = stillLayout(
    [{ x: 8, y: 200, width: 1264, height: 44 }, ...row, { x: 8, y: 90, width: 60, height: 20 }],
    page,
  );
  const badges = framed.map(({ badge }) => badge);

  for (const [index, badge] of badges.entries()) {
    const others = [
      page.caption,
      ...framed.map(({ frame }) => frame),
      ...badges.toSpliced(index, 1),
    ];
    expect(others.filter((other) => !apart(badge, other))).toEqual([]);
  }
  for (const { frame } of framed) {
    expect(frame.x + frame.width).toBeLessThanOrEqual(shown.x + shown.width);
    expect(frame.y + frame.height).toBeLessThanOrEqual(shown.y + shown.height);
  }
});

test("a still of a small part shows the part and the caption, not the empty rest of the page", () => {
  const { shown } = stillLayout([{ x: 8, y: 139, width: 16, height: 16 }], page);

  expect(shown).toEqual({ x: 0, y: 0, width: 448, height: 209 });
});

test("the name of a case comes back from the file that holds its still, and a name the file could not hold whole is refused", () => {
  expect(caseImageOf(`x/attempt-1/screenshots/012-${caseStillLabel("press-an-option")}.png`)).toBe(
    "press-an-option",
  );
  expect(caseImageOf("x/attempt-1/screenshots/failed.png")).toBeUndefined();
  for (const name of ["Press", "press_it", "a".repeat(25), ""]) {
    expect(() => caseStillLabel(name)).toThrow("cannot name the image of a case");
  }
});

test("a part outside the window is refused, since its frame would not show", () => {
  const below = { x: 20, y: 900, width: 200, height: 40 };

  expect(() => stillLayout([null, below], page)).toThrow(
    "Part 2 of the still is outside the window",
  );
});

test("an arrow points at its part from a side where it covers no text or control of the page, and gives way to the number alone when every side is full", () => {
  const part = { x: 100, y: 200, width: 40, height: 20 };
  const label = { x: 150, y: 200, width: 120, height: 20 };
  const markOver = (content: readonly Box[]) => stillLayout([part], { ...page, content }).framed[0];

  expect(markOver([])?.arrow).toEqual({ from: { x: 178, y: 210 }, to: { x: 146, y: 210 } });
  expect(markOver([label])?.arrow).toEqual({ from: { x: 120, y: 258 }, to: { x: 120, y: 226 } });
  const around = [
    { x: 180, y: 200, width: 20, height: 20 },
    { x: 20, y: 200, width: 40, height: 20 },
    { x: 110, y: 250, width: 40, height: 20 },
    { x: 110, y: 150, width: 40, height: 10 },
  ];
  const full = markOver(around);
  expect(full?.arrow).toBeUndefined();
  expect(around.filter((box) => full && !apart(full.badge, box))).toEqual([]);
  expect(markOver([{ x: 0, y: 77, width: 1280, height: 643 }])?.arrow).toBeUndefined();
});

test("a caption in English stops the recording, and one in Japanese does not, also with a prop's name or without kana", () => {
  const refusal = "is not in Japanese";

  expect(() => refuseUnreadable("Press: before. The list is closed.")).toThrow(refusal);
  for (const caption of ["押す前：`opened` は false のまま。", "変更前：未選択。"]) {
    expect(() => refuseUnreadable(caption)).not.toThrow(refusal);
  }
});
