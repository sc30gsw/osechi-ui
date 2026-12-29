import { expect, test } from "vite-plus/test";
import { type RingLayout, ringLayout, type RingOptions } from "#/src/ring-arcs.ts";

const radius = 50 / Math.PI;

const layoutOf = (options: Partial<RingOptions>): RingLayout =>
  ringLayout({
    radius,
    roundCaps: false,
    sectionGap: undefined,
    segments: undefined,
    thickness: 10,
    values: [],
    ...options,
  });

const rounded = (value: number) => Math.round(value * 1000) / 1000;

const drawn = ({ track, sections }: RingLayout) => ({
  track: track.map(({ start, length }) => [rounded(start), rounded(length)]),
  sections: sections.map(({ index, arcs }) => [
    index,
    ...arcs.map(({ start, length }) => [rounded(start), rounded(length)]),
  ]),
});

test("each section starts where the one before it ends, and the track is the rest", () => {
  expect(drawn(layoutOf({ values: [40, 25] }))).toEqual({
    track: [[65, 35]],
    sections: [
      [0, [0, 40]],
      [1, [40, 25]],
    ],
  });
});

test("the first and the last section are drawn under the ones between, and they alone are round", () => {
  const { sections } = layoutOf({ values: [10, 20, 30, 5], roundCaps: true });
  expect(sections.map(({ index, arcs }) => [index, arcs[0].round])).toEqual([
    [0, true],
    [3, true],
    [1, false],
    [2, false],
  ]);
});

test.each([
  [
    [0, 20, 10],
    [1, 2],
  ],
  [
    [10, 20, 0],
    [0, 1],
  ],
  [
    [5, 20, 10, 0],
    [0, 2],
  ],
  [[0, 20, 0], [1]],
  [[0, 0], []],
])(
  "the ends of %j are round at the first and the last section that are drawn: %j",
  (values, wanted) => {
    const { sections } = layoutOf({ values, roundCaps: true });
    expect(sections.filter(({ arcs }) => arcs[0].round).map(({ index }) => index)).toEqual(wanted);
    expect(sections.slice(0, wanted.length).map(({ index }) => index)).toEqual(wanted);
  },
);

test("the sections stand in their own order where no end is round, whatever is drawn", () => {
  const { sections } = layoutOf({ values: [0, 20, 10, 5] });
  expect(sections.map(({ index }) => index)).toEqual([0, 1, 2, 3]);
});

test("a gap is taken from the end of each section, and no section is less than nothing", () => {
  expect(drawn(layoutOf({ values: [5, 30], sectionGap: 36 }))).toEqual({
    track: [[35, 65]],
    sections: [
      [0, [0, 0]],
      [1, [5, 20]],
    ],
  });
});

test.each([
  [[150], [[0, 100]]],
  [[-10], [[0, 0]]],
  [[Number.NaN], [[0, 0]]],
  [
    [80, 80],
    [
      [0, 80],
      [80, 80],
    ],
  ],
])("the values %j are drawn as %j", (values, wanted) => {
  const { sections } = drawn(layoutOf({ values }));
  expect(sections.map(([, arc]) => arc)).toEqual(wanted);
});

test("each segment belongs to the section that reaches its middle, and the rest to the track", () => {
  expect(drawn(layoutOf({ values: [40, 25], segments: 4, sectionGap: 3.6 }))).toEqual({
    track: [[75, 24]],
    sections: [
      [0, [0, 24], [25, 24]],
      [1, [50, 24]],
    ],
  });
});

test("round segments leave room for their ends", () => {
  expect(drawn(layoutOf({ segments: 2, sectionGap: 3.6, roundCaps: true })).track).toEqual([
    [5, 39],
    [55, 39],
  ]);
});

test.each([
  [10, 4],
  [90, 1],
])("%d segments stand %d degrees apart unless told", (segments, degrees) => {
  const [first] = layoutOf({ segments }).track;
  expect(rounded(100 / segments - first.length)).toBe(rounded(degrees / 3.6));
});

test.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])("%d segments are none", (segments) => {
  expect(layoutOf({ values: [40], segments })).toEqual(layoutOf({ values: [40] }));
});
