import { expect, test } from "vite-plus/test";
import { type RovingStep, stepPastDisabled } from "#/packages/core/src/roving-step.ts";

type Layout = { vertical: boolean; rightToLeft: boolean; loop: boolean };

type Step = RovingStep;

function sameStep(step: Step, expected: Step): boolean {
  switch (step.handled) {
    case false:
      return expected.handled === false;
    case true:
      return expected.handled === true && step.to === expected.to;
    default: {
      const exhaustive: never = step;
      return exhaustive;
    }
  }
}

function tabsStep(disabled: readonly boolean[], from: number, key: string, layout: Layout): Step {
  return stepPastDisabled(disabled, from, key, layout, "exceptPlainMoves");
}

function accordionStep(
  disabled: readonly boolean[],
  from: number,
  key: string,
  loop: boolean,
): Step {
  return stepPastDisabled(
    disabled,
    from,
    key,
    { vertical: true, rightToLeft: false, loop },
    "everyMove",
  );
}

const keys = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End", "Enter", "a"];

const flags = [false, true];

const layouts = flags.flatMap((vertical) =>
  flags.flatMap((rightToLeft) => flags.map((loop) => ({ vertical, rightToLeft, loop }))),
);

const lists = Array.from({ length: 6 }, (_, size) =>
  Array.from({ length: 2 ** size }, (_, mask) =>
    Array.from({ length: size }, (_, index) => (mask & (2 ** index)) !== 0),
  ),
).flat();

function startsOf(list: readonly boolean[]): number[] {
  return list.length === 0 ? [-1, 0] : list.map((_, index) => index);
}

function directionOf(key: string, layout: Layout): number | undefined {
  const horizontal = layout.rightToLeft ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
  const [forward, backward] = layout.vertical ? ["ArrowDown", "ArrowUp"] : horizontal;
  if (key === forward) return 1;
  return key === backward ? -1 : undefined;
}

function visitsOf(count: number, from: number, key: string, layout: Layout): number[] | undefined {
  const all = Array.from({ length: count }, (_, index) => index);
  if (key === "Home") return all;
  if (key === "End") return all.toReversed();
  const by = directionOf(key, layout);
  if (by === undefined) return undefined;
  const reached = all.map((walked) => from + (walked + 1) * by);
  const visits = layout.loop ? reached.map((at) => (at + count) % count) : reached;
  const outside = visits.findIndex((at) => at < 0 || at >= count);
  return outside === -1 ? visits : visits.slice(0, outside);
}

function firstEnabled(list: readonly boolean[], visits: readonly number[], from: number): number {
  return visits.find((index) => list[index] === false) ?? from;
}

function tabsExpected(list: readonly boolean[], from: number, key: string, layout: Layout): Step {
  const visits = visitsOf(list.length, from, key, layout);
  const [first] = visits ?? [];
  const moves = first !== undefined && first !== from && list[first] === false;
  if (visits === undefined || list.length === 0 || moves) return { handled: false };
  return { handled: true, to: firstEnabled(list, visits, from) };
}

function accordionExpected(
  list: readonly boolean[],
  from: number,
  key: string,
  loop: boolean,
): Step {
  const visits = visitsOf(list.length, from, key, { vertical: true, rightToLeft: false, loop });
  if (visits === undefined || list.length === 0) return { handled: false };
  return { handled: true, to: firstEnabled(list, visits, from) };
}

test(
  "Home and End step focus from a disabled tab to the first and the last enabled tab",
  { tags: ["rule:restated-model-tied"] },
  () => {
    const layout = { vertical: false, rightToLeft: false, loop: false };

    expect(tabsStep([true, true, false], 1, "Home", layout)).toEqual({ handled: true, to: 2 });
    expect(tabsStep([false, true, true], 1, "End", layout)).toEqual({ handled: true, to: 0 });
  },
);

test(
  "the tabs step leaves a key to the SDK when the first item it points at is another enabled one, and otherwise walks to the next enabled item that way or stays where it is, for every list of up to five items, every disabled set, start, key and layout",
  { tags: ["rule:restated-model-tied"] },
  () => {
    const answers = lists.flatMap((list) =>
      startsOf(list).flatMap((from) =>
        keys.flatMap((key) =>
          layouts.map((layout) => ({
            list,
            from,
            key,
            layout,
            step: tabsStep(list, from, key, layout),
            expected: tabsExpected(list, from, key, layout),
          })),
        ),
      ),
    );

    expect(answers.filter(({ step, expected }) => !sameStep(step, expected))).toEqual([]);
    expect(answers.length).toBe(16_640);
    expect(answers.filter(({ step }) => step.handled).length).toBe(4880);
  },
);

test(
  "the accordion step moves focus on ArrowDown, ArrowUp, Home and End to the first enabled control that way, wrapping only with loop and staying put when none is, and leaves every other key, for every list of up to five controls, every disabled set, start and loop",
  { tags: ["rule:restated-model-tied"] },
  () => {
    const answers = lists.flatMap((list) =>
      startsOf(list).flatMap((from) =>
        keys.flatMap((key) =>
          flags.map((loop) => ({
            list,
            from,
            key,
            loop,
            step: accordionStep(list, from, key, loop),
            expected: accordionExpected(list, from, key, loop),
          })),
        ),
      ),
    );

    expect(answers.filter(({ step, expected }) => !sameStep(step, expected))).toEqual([]);
    expect(answers.length).toBe(4160);
    expect(answers.filter(({ step }) => step.handled).length).toBe(2064);
  },
);
