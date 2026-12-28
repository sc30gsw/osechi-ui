import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import { level, tiltAfter, type TiltSignal } from "#/src/internal-tilt.ts";

const angle = fc.option(fc.integer({ min: -180, max: 180 }), { nil: null });
const size = fc.constantFrom(0, 50, 200);
const place = fc.integer({ min: -400, max: 400 });

const signals: fc.Arbitrary<TiltSignal> = fc.oneof(
  fc.record({ type: fc.constant("oriented" as const), beta: angle, gamma: angle }),
  fc.record({
    type: fc.constant("moved" as const),
    x: place,
    y: place,
    box: fc.record({ left: place, top: place, width: size, height: size }),
  }),
  fc.constant({ type: "left" as const }),
);

function isReport(signal: TiltSignal): boolean {
  return signal.type === "oriented" && Boolean(signal.beta || signal.gamma);
}

function expectedAfter(taken: readonly TiltSignal[]) {
  const firstReport = taken.findIndex(isReport);
  if (firstReport !== -1) {
    const last = taken.slice(firstReport).findLast((signal) => signal.type === "oriented");
    return {
      source: "deviceOrientation",
      roll: 0 - (last?.beta ?? 0) / 90,
      tilt: (last?.gamma ?? 0) / 90,
    };
  }
  const last = taken.findLast(
    (signal) =>
      signal.type === "left" ||
      (signal.type === "moved" && signal.box.width > 0 && signal.box.height > 0),
  );
  if (last?.type !== "moved") return level;
  return {
    source: "mouse",
    roll: 0 - (last.y - last.box.top - last.box.height / 2) / last.box.height,
    tilt: (last.x - last.box.left - last.box.width / 2) / last.box.width,
  };
}

test("for any sequence of mouse moves, leaves and orientation reports, the reading is the last report from the first real one on, and before it the last move over an element with a size since the mouse left", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.array(signals, { maxLength: 12 }), (taken) => {
      expect(taken.reduce(tiltAfter, level)).toEqual(expectedAfter(taken));
    }),
  );
});

test("a mouse on the centre and a flat device read 0, never -0", () => {
  const box = { left: 0, top: 0, width: 200, height: 100 };
  const centred = tiltAfter(level, { type: "moved", x: 100, y: 50, box });
  const flat = tiltAfter(tiltAfter(level, { type: "oriented", beta: 1, gamma: 1 }), {
    type: "oriented",
    beta: 0,
    gamma: 0,
  });

  expect(centred).toStrictEqual(level);
  expect(flat).toStrictEqual({ source: "deviceOrientation", roll: 0, tilt: 0 });
});
