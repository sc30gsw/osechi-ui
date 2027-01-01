import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createControllable } from "#/src/internal-controllable.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";

function counted(settle?: (value: number) => number, first = 0) {
  const [outside, setOutside] = createSignal<number | undefined>(undefined);
  const calls: number[] = [];
  const { shown, request } = mount(() =>
    createControllable<number>({
      value: outside,
      first: () => first,
      settle,
      onChange: (value) => calls.push(value),
    }),
  );
  return { shown, request, setOutside, calls };
}

const more = (staged: number) => staged + 1;

test("uncontrolled, a request decides on the value staged before it, and one that changes nothing calls nothing", () => {
  const { shown, request, calls } = counted();

  request(more);
  request(more);
  request((staged) => staged);
  flush();
  expect([shown(), calls]).toEqual([2, [1, 2]]);
  request(() => 2);
  flush();
  expect(calls).toEqual([1, 2]);
});

test("controlled, a request decides on the request before it in the same tick, else on the consumer's value, and leaves the inside value alone", () => {
  const { shown, request, setOutside, calls } = counted();
  setOutside(5);
  flush();

  request(more);
  request(more);
  flush();
  request(() => 5);
  expect([shown(), calls]).toEqual([5, [6, 7, 5]]);
  setOutside(undefined);
  flush();
  expect(shown()).toBe(0);
});

test("what settle changes stays changed and is told once, and a request after it decides on what is shown", () => {
  const [most, setMost] = createSignal(9);
  const { shown, request, calls } = counted((value) => Math.min(value, most()), 8);

  setMost(3);
  flush();
  expect([shown(), calls]).toEqual([3, [3]]);
  setMost(9);
  flush();
  expect([shown(), calls]).toEqual([3, [3]]);
  request(() => 8);
  flush();
  expect([shown(), calls]).toEqual([8, [3, 8]]);
});

test("once a controlled value that settle changed goes away, the first value is shown", () => {
  const { shown, setOutside, calls } = counted((value) => Math.min(value, 3));
  setOutside(8);
  flush();
  expect([shown(), calls]).toEqual([3, [3]]);

  setOutside(undefined);
  flush();
  expect(shown()).toBe(0);
});

test("a change of settle that gives a controlled value the same correction tells nothing again", () => {
  const [most, setMost] = createSignal(5);
  const { setOutside, calls } = counted((value) => Math.min(value, most(), 3));
  setOutside(8);
  flush();

  setMost(4);
  flush();
  expect(calls).toEqual([3]);
});
