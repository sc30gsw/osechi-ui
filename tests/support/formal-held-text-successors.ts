import { lookAfter, textToShow } from "#/packages/core/src/held-text-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "HeldText";
const texts = ["a", "b"];

type Kernel = { readonly lookAfter: typeof lookAfter; readonly textToShow: typeof textToShow };

export function heldTextSuccessors(
  vars: Vars,
  kernel: Kernel = { lookAfter, textToShow },
): Successor[] {
  const live = stringIn(vars.page, where) === "live";
  const held = stringIn(vars.held, where);
  const shows = stringIn(vars.shows, where);
  const writes = texts
    .filter((text) => text !== held)
    .map((text) => ({
      label: `write_${text}`,
      to: { ...vars, held: text, shows: live ? text : shows },
    }));
  if (!live) return writes;
  const composing = booleanIn(vars.composing, where);
  const owedLater = booleanIn(vars.owedLater, where);
  const waitsForChange = stringIn(vars.hears, where) === "change";
  const looked = composing ? shows : kernel.textToShow(held === "none" ? undefined : held, shows);
  if (booleanIn(vars.owedNow, where)) {
    return [{ label: "look", to: { ...vars, shows: looked, owedNow: false } }];
  }
  const owedAfter = (heard: Parameters<typeof lookAfter>[0], stillComposing = composing) => {
    const when = kernel.lookAfter(heard, { composing: stillComposing, waitsForChange });
    return { owedNow: when === "now", owedLater: owedLater || when === "later" };
  };
  const typed = texts
    .filter((text) => text !== shows)
    .flatMap((text) => {
      const to = { ...vars, shows: text, ...owedAfter("input") };
      const refused = { label: `refuse_${text}`, to };
      return waitsForChange
        ? [refused]
        : [refused, { label: `take_${text}`, to: { ...to, held: text } }];
    });
  const committed = { ...vars, ...owedAfter("change") };
  return [
    ...typed,
    { label: "commitRefused", to: committed },
    ...(waitsForChange && held !== shows
      ? [{ label: "commitTaken", to: { ...committed, held: shows } }]
      : []),
    composing
      ? {
          label: "endComposing",
          to: { ...vars, composing: false, ...owedAfter("compositionend", false) },
        }
      : { label: "startComposing", to: { ...vars, composing: true } },
    ...(owedLater
      ? [{ label: "lookLater", to: { ...vars, shows: looked, owedLater: false } }]
      : []),
    ...writes,
    { label: "leave", to: { ...vars, page: "left", composing: false, owedLater: false } },
  ];
}
