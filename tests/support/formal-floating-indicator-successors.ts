import {
  callAfter,
  indicatorAfter,
  type IndicatorCause,
  type IndicatorPlace,
  type IndicatorState,
  settledBy,
  stillAt,
} from "#/packages/core/src/floating-indicator-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  recordIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const where = "FloatingIndicator";
const targets = ["one", "two"] as const;
const boxes = ["gone", "left", "beside", "right", "wide"] as const;

const places: Readonly<Record<string, IndicatorPlace | undefined>> = {
  left: { top: 0, left: 0, width: 80, height: 40 },
  beside: { top: 0, left: 0.5, width: 80, height: 40 },
  right: { top: 0, left: 80, width: 80, height: 40 },
  wide: { top: 0, left: 80, width: 120, height: 40 },
};

const nameOf = ({ place }: IndicatorState) =>
  Object.keys(places).find((name) => places[name] === place) ?? "gone";

function waitsIn(value: TlaValue): readonly TlaValue[] {
  if (!Array.isArray(value)) throw new Error(`${where}: waits is a set.`);
  return value;
}

const setOf = (...waits: readonly (string | false)[]) => waits.filter((wait) => wait !== false);

export function floatingIndicatorSuccessors(vars: Vars, after = indicatorAfter): Successor[] {
  const target = stringIn(vars.target, where);
  const drawn = recordIn(vars.boxes, where);
  const hidden = booleanIn(vars.hidden, where);
  const waits = waitsIn(vars.waits);
  const place = places[stringIn(vars.place, where)];
  const now: IndicatorState = booleanIn(vars.sliding, where)
    ? { place, sliding: true }
    : stillAt(place);
  const reached = (next: IndicatorState): Vars => ({
    place: nameOf(next),
    sliding: next.sliding,
    heard: callAfter(now, next) ?? vars.heard,
  });
  const moved = (cause: IndicatorCause, box: string): Vars => {
    const next = after(now, cause, places[box], hidden);
    if (next === now) return {};
    return {
      ...reached(next),
      waits: setOf(next.sliding && "current", waits.length > 0 && "stale"),
    };
  };
  const step = (label: string, changed: Vars): Successor => ({
    label,
    to: { ...vars, ...changed },
  });
  const boxOf = (name: string) => (name === "none" ? "gone" : stringIn(drawn[name], where));
  return [
    ...["none", ...targets]
      .filter((next) => next !== target)
      .map((next) => step(`aim_${next}`, { target: next, ...moved("target", boxOf(next)) })),
    ...targets.flatMap((one) =>
      boxes
        .filter((box) => box !== boxOf(one))
        .map((box) =>
          step(`resize_${one}_${box}`, {
            boxes: { ...drawn, [one]: box },
            ...(one === target ? moved("box", box) : {}),
          }),
        ),
    ),
    ...(target === "none"
      ? []
      : boxes
          .filter((box) => box !== boxOf(target))
          .map((box) =>
            step(`reorder_${box}`, {
              boxes: { ...drawn, [target]: box },
              ...moved("order", box),
            }),
          )),
    ...(waits.includes("current")
      ? [
          step("finish", {
            ...reached(after(settledBy(now, now), "box", places[boxOf(target)], hidden)),
            waits: setOf(waits.includes("stale") && "stale"),
          }),
        ]
      : []),
    ...(waits.includes("stale")
      ? [
          step("finishStale", {
            ...reached(after(settledBy(now, { ...now }), "box", places[boxOf(target)], hidden)),
            waits: setOf(waits.includes("current") && "current"),
          }),
        ]
      : []),
    ...(hidden ? [step("reveal", { ...moved("box", boxOf(target)), hidden: false })] : []),
  ];
}
