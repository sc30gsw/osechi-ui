import { createMemo, createRoot, createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import {
  access,
  accessUntracked,
  optionIfLoaded,
  optionOrLast,
  undoneIfItThrows,
} from "#/src/internal-access.ts";

test("access gives a value as it is and calls an accessor", () => {
  expect([access(1), access(() => 2)]).toEqual([1, 2]);
});

test("accessUntracked calls an accessor without tracking it", () => {
  createRoot((dispose) => {
    const [value] = createSignal(3);
    expect([accessUntracked(value), accessUntracked(4)]).toEqual([3, 4]);
    dispose();
  });
});

test(
  "optionIfLoaded gives undefined for an option that is still loading, its value once it has loaded, and throws any other error",
  { tags: ["rule:nothing-packages-primitives"] },
  async () => {
    const answer = Promise.withResolvers<number>();
    const { loading, dispose } = createRoot((dispose) => ({
      loading: createMemo(() => answer.promise),
      dispose,
    }));
    expect([optionIfLoaded(() => loading), optionIfLoaded(() => 4)]).toEqual([undefined, 4]);
    answer.resolve(3);
    await answer.promise;
    flush();
    expect(optionIfLoaded(() => loading)).toBe(3);
    dispose();

    const broken = new Error("broken");
    expect(() =>
      optionIfLoaded(() => {
        throw broken;
      }),
    ).toThrow(broken);
  },
);

test("undoneIfItThrows gives the result, and undoes the work only when it throws, with the same error", () => {
  const undone: string[] = [];
  const undo = () => undone.push("undone");
  const broken = new Error("broken");

  expect([undoneIfItThrows(() => 1, undo), undone]).toEqual([1, []]);
  expect(() =>
    undoneIfItThrows(() => {
      throw broken;
    }, undo),
  ).toThrow(broken);
  expect(undone).toEqual(["undone"]);
});

test(
  "optionOrLast gives the option as it is, the last value when the option throws, and throws what the last value throws",
  { tags: ["rule:nothing-packages-primitives"] },
  () => {
    const broken = new Error("broken");
    const breaks = () => {
      throw broken;
    };
    expect([
      optionOrLast(
        () => 1,
        () => 3,
      ),
      optionOrLast(
        () => () => 2,
        () => 3,
      ),
      optionOrLast(
        () => breaks,
        () => 3,
      ),
    ]).toEqual([1, 2, 3]);
    expect(() => optionOrLast(() => breaks, breaks)).toThrow(broken);
  },
);
