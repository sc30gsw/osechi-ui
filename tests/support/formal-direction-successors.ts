import {
  directionRead,
  otherDirection,
  writesThePage,
} from "#/packages/core/src/direction-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Direction";
const pages = ["none", "ltr", "rtl", "auto"] as const;

type Direction = Parameters<typeof otherDirection>[0];

function directionIn(value: Vars[string]): Direction {
  const held = stringIn(value, where);
  if (held === "ltr" || held === "rtl") return held;
  throw new Error(`${where}: the model holds ${held}, which is no direction.`);
}

export function directionSuccessors(vars: Vars, writes = writesThePage): Successor[] {
  const page = stringIn(vars.page, where);
  const given = page === "none" ? null : page;
  const held = directionIn(vars.held);
  const detects = booleanIn(vars.detects, where);
  const mounted = booleanIn(vars.mounted, where);
  const waiting = booleanIn(vars.waiting, where);
  const observes = mounted && detects;
  const step = (label: string, changed: Vars): Successor => ({
    label,
    to: { ...vars, ...changed },
  });
  const set = (label: string, next: Direction) =>
    step(label, {
      page: next,
      held: next,
      waiting: waiting || (observes && writes(given, next)),
    });

  const written = pages.flatMap((value) =>
    value === page ? [] : [step(`write_${value}`, { page: value, waiting: waiting || observes })],
  );
  if (!mounted) {
    const read = detects ? directionRead(held, given) : held;
    return [...written, step("mount", { mounted: true, held: read })];
  }
  return [
    ...written,
    ...(waiting ? [step("look", { waiting: false, held: directionRead(held, given) })] : []),
    set("set_ltr", "ltr"),
    set("set_rtl", "rtl"),
    set("toggle", otherDirection(held)),
    detects
      ? step("detectOff", { detects: false, switched: true, waiting: false })
      : step("detectOn", { detects: true, switched: true }),
  ];
}
