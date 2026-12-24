import {
  copyAfter,
  type CopyEvent,
  type CopyOutcome,
} from "#/packages/primitives/src/internal-clipboard-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { numberIn, stringIn, type TlaValue, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Clipboard";
const copies = [1, 2, 3] as const;
const refusals = copies.map((copy) => new Error(`copy ${copy} was refused`));

function phasesIn(value: TlaValue): string[] {
  if (!Array.isArray(value)) throw new Error(`${where}: the model holds no list of copies.`);
  return value.map((phase) => stringIn(phase, where));
}

function outcomeOf(kind: string, by: number): CopyOutcome {
  if (kind === "failed") return { kind, error: refusals[by - 1] };
  return { kind: kind === "copied" ? kind : "none" };
}

export function clipboardSuccessors(vars: Vars, step = copyAfter): Successor[] {
  const writes = phasesIn(vars.writes);
  const latest = numberIn(vars.latest, where);
  const by = numberIn(vars.by, where);
  const held = { latest, outcome: outcomeOf(stringIn(vars.outcome, where), by) };

  const taken = (label: string, event: CopyEvent, copy?: { id: number; phase: string }) => {
    const next = step(
      event.kind === "ask" && copy ? { ...held, latest: copy.id - 1 } : held,
      event,
    );
    const { outcome } = next;
    const settles = event.kind === "written" || event.kind === "refused";
    const settledBy = settles && outcome !== held.outcome ? event.copy : by;
    return {
      label,
      to: {
        writes: copy ? writes.with(copy.id - 1, copy.phase) : writes,
        latest: event.kind === "reset" && next.latest > held.latest ? 0 : next.latest,
        outcome: outcome.kind,
        by:
          outcome.kind === "none"
            ? 0
            : outcome.kind === "failed"
              ? refusals.indexOf(outcome.error) + 1
              : settledBy,
      },
    };
  };

  const next = writes.indexOf("unasked") + 1;
  return [
    ...(next === 0 ? [] : [taken(`ask_${next}`, { kind: "ask" }, { id: next, phase: "pending" })]),
    ...copies
      .filter((copy) => writes[copy - 1] === "pending")
      .flatMap((copy) => [
        taken(`land_${copy}`, { kind: "written", copy }, { id: copy, phase: "done" }),
        taken(
          `refuse_${copy}`,
          { kind: "refused", copy, error: refusals[copy - 1] },
          { id: copy, phase: "done" },
        ),
      ]),
    ...(held.outcome.kind === "copied" ? [taken("expire", { kind: "expire" })] : []),
    taken("reset", { kind: "reset" }),
  ];
}
