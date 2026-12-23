import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createControllable } from "#/src/internal-controllable.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";

function counted(settle?: (value: number) => number, first = 0) {
  const [outside, setOutside] = createSignal<number | undefined>(undefined);
  const calls: number[] = [];
  const { settled, request } = mount(() =>
    createControllable<number>({
      value: outside,
      first: () => first,
      settle,
      onChange: (value) => calls.push(value),
    }),
  );
  return { settled, request, setOutside, calls };
}

const more = (staged: number) => staged + 1;

test("uncontrolled, a request decides on the value staged before it, and one that changes nothing calls nothing", () => {
  const { settled, request, calls } = counted();

  request(more);
  request(more);
  request((staged) => staged);
  flush();
  expect([settled().shown, calls]).toEqual([2, [1, 2]]);
  request(() => 2);
  flush();
  expect(calls).toEqual([1, 2]);
});

test("controlled, a request decides on the request before it in the same tick, else on the consumer's value, and leaves the inside value alone", () => {
  const { settled, request, setOutside, calls } = counted();
  setOutside(5);
  flush();

  request(more);
  request(more);
  flush();
  request(() => 5);
  expect([settled().shown, calls]).toEqual([5, [6, 7, 5]]);
  setOutside(undefined);
  flush();
  expect(settled().shown).toBe(0);
});

test("what settle changes stays changed, and a request after it decides on what is shown", () => {
  const [most, setMost] = createSignal(9);
  const { settled, request, calls } = counted((value) => Math.min(value, most()), 8);

  setMost(3);
  flush();
  expect([settled().given, settled().shown]).toEqual([8, 3]);
  setMost(9);
  flush();
  expect([settled().given, settled().shown]).toEqual([3, 3]);
  request(() => 8);
  flush();
  expect([settled().shown, calls]).toEqual([8, [8]]);
});
