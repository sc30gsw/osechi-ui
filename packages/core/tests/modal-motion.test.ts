import { expect, test } from "vite-plus/test";
import { growsFromTheTarget, layerMotion } from "#/src/layer-motion.ts";

const timing = {
  enter: 200,
  exit: 200,
  enterDelay: undefined,
  exitDelay: undefined,
  timingFunction: "ease",
};

test("a transition that moves the transform origin on its out side writes it apart from the one on its in side", () => {
  const style = layerMotion(
    {
      in: { "transform-origin": "top left" },
      out: { "transform-origin": "bottom right" },
      transitionProperty: "transform",
    },
    timing,
    false,
  );

  expect(style["--layer-in-transform-origin"]).toBe("top left");
  expect(style["--layer-from-transform-origin"]).toBe("bottom right");
  expect(style["--layer-out-transform-origin"]).toBe("bottom right");
});

test("an origin both sides share is written for both", () => {
  const style = layerMotion(
    { in: {}, out: {}, common: { "transform-origin": "top" }, transitionProperty: "transform" },
    timing,
    false,
  );

  expect(style["--layer-in-transform-origin"]).toBe("top");
  expect(style["--layer-out-transform-origin"]).toBe("top");
});

test.for([
  ["a named transition", "pop"],
  ["the transition of a layer by default", growsFromTheTarget("bottom")],
] as const)("with no duration and no delay, %s starts as it is shown", ([, transition]) => {
  const starts = (enter: number, enterDelay: number | undefined) => {
    const style = layerMotion(transition, { ...timing, enter, enterDelay }, false);
    return (["opacity", "transform", "transform-origin"] as const).map(
      (moved) => style[`--layer-from-${moved}`] === style[`--layer-in-${moved}`],
    );
  };

  expect(starts(0, undefined)).toEqual([true, true, true]);
  expect(starts(0, 100)[0], "the opacity after a delay").toBe(false);
  expect(starts(200, undefined)[0], "the opacity over a duration").toBe(false);
});
