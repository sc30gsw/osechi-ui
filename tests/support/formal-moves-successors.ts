import {
  changeListAt,
  type Follow,
  followRows,
  landedErrors,
  type ListOperation,
  moveListKeys,
  slotsAfter,
  unjudgedRow,
} from "#/packages/form/src/internal-lists.ts";
import {
  idleTiming,
  type Timing,
  timingAfter,
  type TimingEvent,
} from "#/packages/form/src/internal-timing.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  numberIn,
  numbersIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const list = "items";
const where = "ValidationMoves";
const maxRows = 3;
const maxMoves = 2;
const tickets = [1, 2] as const;
const indexes = [1, 2, 3] as const;

type Run = { phase: string; scope: string; spots: number[]; judged: number[] };
type Entry = [index: number, row: number];

const staleRun: Run = { phase: "stale", scope: "none", spots: [], judged: [] };
const doneRun: Run = { phase: "done", scope: "none", spots: [], judged: [] };

const pathOf = (index: number) => `${list}.${index - 1}`;

function indexIn(follow: Follow, index: number): number {
  const path = follow(pathOf(index));
  return path === undefined ? 0 : Number(path.slice(list.length + 1)) + 1;
}

function runsIn(value: TlaValue): Run[] {
  if (!Array.isArray(value)) throw new Error(`${where}: the model holds no list of runs.`);
  return value.map((run) => {
    if (typeof run !== "object" || run === null || Array.isArray(run)) {
      throw new Error(`${where}: the model holds a run that is no record.`);
    }
    return {
      phase: stringIn(run.phase, where),
      scope: stringIn(run.scope, where),
      spots: numbersIn(run.spots, where),
      judged: numbersIn(run.judged, where),
    };
  });
}

function entriesIn(value: TlaValue): Entry[] {
  if (!Array.isArray(value)) throw new Error(`${where}: the model holds no set of rows.`);
  return value.map((entry) => {
    const [index, row] = numbersIn(entry, where);
    return [index, row];
  });
}

function asSet(entries: readonly Entry[]): Entry[] {
  return entries.toSorted(
    ([left, leftRow], [right, rightRow]) => left - right || leftRow - rightRow,
  );
}

function recordOf(entries: readonly Entry[]): Record<string, number> {
  return Object.fromEntries(entries.map(([index, row]) => [pathOf(index), row]));
}

function entriesOf(record: Readonly<Record<string, number>>): Entry[] {
  return Object.entries(record).map(([path, row]) => [
    Number(path.slice(list.length + 1)) + 1,
    row,
  ]);
}

function timingOf(runs: readonly Run[], waiting: readonly Entry[]): Timing {
  const current = runs.flatMap((run, at) =>
    run.phase === "current" ? [{ run, ticket: at + 1 }] : [],
  );
  return {
    ...idleTiming(),
    issued: runs.filter((run) => run.phase !== "unissued").length,
    form: current.find(({ run }) => run.scope === "form")?.ticket ?? 0,
    fields: new Map(
      current.flatMap(({ run, ticket }) =>
        run.scope === "field" ? [[pathOf(run.spots[0]), ticket]] : [],
      ),
    ),
    waiting: new Set(waiting.map(([index]) => pathOf(index))),
  };
}

function held(runs: readonly Run[], timing: Timing): Run[] {
  const current = new Set([timing.form, ...timing.fields.values()]);
  return runs.map((run, at) => (run.phase === "current" && !current.has(at + 1) ? staleRun : run));
}

export function validationMovesSuccessors(vars: Vars, step = timingAfter): Successor[] {
  const rows = numbersIn(vars.rows, where);
  const made = numberIn(vars.made, where);
  const moves = numberIn(vars.moves, where);
  const runs = runsIn(vars.runs);
  const waiting = entriesIn(vars.waiting);
  const errors = entriesIn(vars.errors);
  const timing = timingOf(runs, waiting);
  const unissued = runs.findIndex((run) => run.phase === "unissued");

  const stepped = (from: Timing, event: TimingEvent) => step(from, event).timing;
  const waitingIn = (next: Timing, follow: Follow) =>
    asSet(
      waiting.flatMap(([index, row]): Entry[] => {
        const at = indexIn(follow, index);
        return at !== 0 && next.waiting.has(pathOf(at)) ? [[at, row]] : [];
      }),
    );
  const unmoved: Follow = (key) => key;

  const started = (from: Timing, path: string | undefined, run: Run): Vars => {
    const next = stepped(from, { kind: "start", path });
    return {
      ...vars,
      runs: held(runs.with(unissued, run), next),
      waiting: waitingIn(next, unmoved),
    };
  };
  const fieldRun = (index: number): Run => ({
    phase: "current",
    scope: "field",
    spots: [index],
    judged: [rows[index - 1]],
  });

  const clearedAt = (index: number) => asSet(errors.filter(([at]) => at !== index));

  const starts: Successor[] =
    unissued === -1
      ? []
      : [
          {
            label: "validate",
            to: started(timing, undefined, {
              phase: "current",
              scope: "form",
              spots: rows.map((_row, at) => at + 1),
              judged: rows,
            }),
          },
          ...rows.map((_row, at) => ({
            label: `validateField_${at + 1}`,
            to: started(timing, pathOf(at + 1), fieldRun(at + 1)),
          })),
          ...indexes.flatMap((index): Successor[] => {
            const fired = step(timing, { kind: "fire", path: pathOf(index) });
            return fired.current
              ? [
                  {
                    label: `fire_${index}`,
                    to: {
                      ...started(fired.timing, pathOf(index), fieldRun(index)),
                      errors: clearedAt(index),
                    },
                  },
                ]
              : [];
          }),
        ];

  const edits = rows.map((row, at): Successor => {
    const next = stepped(timing, { kind: "wait", path: pathOf(at + 1) });
    const added: Entry[] = waiting.some(([index]) => index === at + 1) ? [] : [[at + 1, row]];
    return {
      label: `edit_${at + 1}`,
      to: {
        ...vars,
        runs: held(runs, next),
        errors: clearedAt(at + 1),
        waiting: asSet([...waiting, ...added].filter(([index]) => next.waiting.has(pathOf(index)))),
      },
    };
  });

  const written = (run: Run): Entry[] => {
    if (run.scope === "field") {
      const [spot] = run.spots;
      return asSet([...errors.filter(([index]) => index !== spot), [spot, run.judged[0]]]);
    }
    const judged = recordOf(run.judged.map((row, at): Entry => [at + 1, row]));
    const follow: Follow = (key) => {
      const spot = run.spots[Number(key.slice(list.length + 1))];
      return spot === 0 ? undefined : pathOf(spot);
    };
    const inserted = rows.flatMap((row, at) => (run.judged.includes(row) ? [] : [pathOf(at + 1)]));
    return asSet(entriesOf(landedErrors(recordOf(errors), judged, follow, inserted)));
  };

  const arrivals = tickets.flatMap((ticket): Successor[] => {
    const run = runs[ticket - 1];
    if (run.phase !== "current" && run.phase !== "stale") return [];
    const path = run.scope === "field" ? pathOf(run.spots[0]) : undefined;
    const settled = step(timing, { kind: "settle", path, ticket });
    return [
      {
        label: `arrive_${ticket}`,
        to: {
          ...vars,
          runs: runs.with(ticket - 1, doneRun),
          errors: settled.current ? written(run) : errors,
        },
      },
    ];
  });

  const moved = (label: string, operation: ListOperation<number>): Successor => {
    const follow = followRows(list, operation, rows.length);
    const next = stepped(timing, { kind: "move", fields: follow, waiting: follow });
    const values: unknown = changeListAt(list, operation, { [list]: rows });
    const placed = numbersIn((values as Vars)[list], where);
    const unjudged = unjudgedRow(list, operation, rows.length);
    const rowsAfter = slotsAfter(operation, rows.length).map((slot, at) =>
      slot === undefined || unjudged === pathOf(at + 1) ? placed[at] : rows[slot],
    );
    const followed = runs.map((run): Run => {
      if (run.phase !== "current") return run;
      return { ...run, spots: run.spots.map((spot) => (spot === 0 ? 0 : indexIn(follow, spot))) };
    });
    const settled = entriesOf(moveListKeys(list, operation, recordOf(errors), rows.length));
    return {
      label,
      to: {
        ...vars,
        rows: rowsAfter,
        made: unjudged === undefined ? made : made + 1,
        moves: moves + 1,
        runs: held(followed, next),
        waiting: waitingIn(next, follow),
        errors: asSet(settled),
      },
    };
  };

  const changes =
    moves >= maxMoves
      ? []
      : [
          ...(rows.length < maxRows
            ? Array.from({ length: rows.length + 1 }, (_slot, at) =>
                moved(`insert_${at + 1}`, { kind: "insert", index: at, item: made + 1 }),
              )
            : []),
          ...rows.map((_row, at) => moved(`remove_${at + 1}`, { kind: "remove", index: at })),
          ...rows.flatMap((_row, from) =>
            rows.flatMap((_other, to) =>
              from === to
                ? []
                : [moved(`reorder_${from + 1}_${to + 1}`, { kind: "reorder", from, to })],
            ),
          ),
          ...rows.map((_row, at) =>
            moved(`replace_${at + 1}`, { kind: "replace", index: at, item: made + 1 }),
          ),
        ];

  return [...starts, ...edits, ...arrivals, ...changes];
}
