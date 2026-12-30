import {
  keyAfter,
  landedErrors,
  listAfter,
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
  timingMoved,
} from "#/packages/form/src/internal-timing.ts";

type Index = 1 | 2 | 3;
type Ticket = 1 | 2;
type Run = {
  phase: "none" | "current" | "stale";
  scope: "none" | "form" | "field";
  spots: number[];
  judged: number[];
};
type Entry = { at: number; row: number };

const list = "items";
const maxRows = 3;
const maxMoves = 2;
const tickets = [1, 2] as const;
const runIn = (phase: "none" | "stale"): Run => ({ phase, scope: "none", spots: [], judged: [] });
const copyOf = (run: Run): Run => ({
  ...run,
  spots: [...run.spots],
  judged: [...run.judged],
});

let moves!: 0 | 1 | 2;
let rows: number[] = [1, 2];
let made = 2;
let issued!: 0 | 1 | 2;
let runs: Run[] = [runIn("none"), runIn("none")];
let waiting: Entry[] = [];
let errors: Entry[] = [];

if (moves === 2 || issued !== moves) process.exit();

const demand = (holds: boolean, rule: string) => {
  if (!holds) throw new Error(rule);
};

const pathOf = (at: number) => `${list}.${at - 1}`;

const placeOf = (path: string) => Number.parseInt(path.slice(list.length + 1), 10) + 1;

const placeAfter = (operation: ListOperation<number>, at: number): number => {
  const path = keyAfter(pathOf(at), list, operation, rows.length);
  return path === undefined ? 0 : placeOf(path);
};

const copiesOf = (entries: readonly Entry[]): Entry[] =>
  entries.map(({ at, row }) => ({ at, row }));

const inOrder = (entries: readonly Entry[]) =>
  copiesOf(entries.toSorted((one, other) => one.at - other.at || one.row - other.row));

const recordOf = (entries: readonly Entry[]) =>
  Object.fromEntries(entries.map(({ at, row }) => [pathOf(at), row]));

const entriesOf = (record: Readonly<Record<string, number>>) =>
  inOrder(Object.entries(record).map(([path, row]) => ({ at: placeOf(path), row })));

const hasEntry = (entries: readonly Entry[], entry: Entry) =>
  entries.some(({ at, row }) => at === entry.at && row === entry.row);

const runOf = (ticket: Ticket) => runs[ticket - 1];

const fieldRunIsAt = (run: Run, at: number) =>
  run.phase === "current" && run.scope === "field" && run.spots[0] === at;

const hasRoom = () => issued < tickets.length;

const timingNow = (): Timing => {
  const fields = new Map<string, number>();
  let form = 0;
  for (const [at, run] of runs.entries()) {
    if (run.phase === "current" && run.scope === "form") form = at + 1;
    if (run.phase === "current" && run.scope === "field") fields.set(pathOf(run.spots[0]), at + 1);
  }
  return {
    ...idleTiming(),
    issued,
    form,
    fields,
    waiting: new Set(waiting.map(({ at }) => pathOf(at))),
  };
};

type Step = ReturnType<typeof timingAfter>;

const isEndedBy = ({ changes }: Step, run: Run, ticket: number) => {
  if (run.phase !== "current") return false;
  if (run.scope === "form") return changes.form !== undefined && changes.form !== ticket;
  return changes.fields !== undefined && changes.fields.get(pathOf(run.spots[0])) !== ticket;
};

const stillWaits = ({ changes }: Step, at: number) =>
  changes.waiting === undefined || changes.waiting.has(pathOf(at));

const apply = (step: Step) => {
  if (step.changes.issued !== undefined) issued = step.changes.issued as 0 | 1 | 2;
  runs = runs.map((run, at) => (isEndedBy(step, run, at + 1) ? runIn("stale") : copyOf(run)));
  waiting = copiesOf(waiting.filter(({ at }) => stillWaits(step, at)));
};

const take = (event: TimingEvent): boolean => {
  const step = timingAfter(timingNow(), event);
  const isCurrent = step.current;
  apply(step);
  return isCurrent;
};

const begin = (run: Run) => {
  runs = runs.map((each, at) => (at === issued - 1 ? copyOf(run) : copyOf(each)));
};

export const validate = () => {
  if (!hasRoom()) return;
  take({ kind: "start" });
  begin({
    phase: "current",
    scope: "form",
    spots: rows.map((_row, at) => at + 1),
    judged: [...rows],
  });
  demand(
    runs.filter((run) => run.phase === "current" && run.scope === "form").length === 1,
    "aFormRunEndsTheOneBefore",
  );
};

const currentRuns = () => runs.filter((run) => run.phase === "current").length;

const fieldRunsAt = (at: number) => runs.filter((run) => fieldRunIsAt(run, at)).length;

const judge = (at: number) => {
  const others = currentRuns() - fieldRunsAt(at);
  const ticket = issued + 1;
  take({ kind: "start", path: pathOf(at) });
  demand(issued === ticket, "eachRunTakesANewTicket");
  begin({ phase: "current", scope: "field", spots: [at], judged: [rows[at - 1]] });
  demand(currentRuns() === others + 1, "aFieldRunEndsOnlyTheOneOfItsRow");
};

const clear = (index: number) => {
  errors = copiesOf(errors.filter(({ at }) => at !== index));
};

export const validateField = (at: Index) => {
  if (at > rows.length || !hasRoom()) return;
  const others = waiting.filter((entry) => entry.at !== at).length;
  judge(at);
  demand(waiting.length === others, "aFieldRunEndsOnlyItsOwnDebounce");
};

export const edit = (at: Index) => {
  if (at > rows.length) return;
  const already = waiting.some((entry) => entry.at === at);
  const before = already ? waiting.length : waiting.length + 1;
  const others = currentRuns() - fieldRunsAt(at);
  const step = timingAfter(timingNow(), { kind: "wait", path: pathOf(at) });
  if (!already) waiting = inOrder([...copiesOf(waiting), { at, row: rows[at - 1] }]);
  apply(step);
  clear(at);
  demand(waiting.length === before, "anEditWaitsBesideTheOthers");
  demand(currentRuns() === others, "anEditEndsOnlyTheRunOfItsRow");
};

export const fire = (at: Index) => {
  if (!hasRoom()) return;
  const isSet = waiting.some((entry) => entry.at === at);
  const step = timingAfter(timingNow(), { kind: "fire", path: pathOf(at) });
  demand(step.current === isSet, "onlyADebounceThatWaitsFires");
  if (!isSet) return;
  apply(step);
  judge(at);
  clear(at);
};

const written = (run: Run): Entry[] => {
  if (run.scope === "field") {
    const [at] = run.spots;
    return inOrder([...errors.filter((entry) => entry.at !== at), { at, row: run.judged[0] }]);
  }
  const judged = recordOf(run.judged.map((row, at) => ({ at: at + 1, row })));
  const places = new Map(
    run.spots.flatMap((spot, at): [string, string][] =>
      spot === 0 ? [] : [[pathOf(at + 1), pathOf(spot)]],
    ),
  );
  const inserted = rows.flatMap((row, at) => (run.judged.includes(row) ? [] : [pathOf(at + 1)]));
  return entriesOf(landedErrors(recordOf(errors), judged, places, inserted));
};

export const arrive = (ticket: Ticket) => {
  const run = copyOf(runOf(ticket));
  if (run.phase === "none") return;
  const others = currentRuns() - (run.phase === "current" ? 1 : 0);
  const isCurrent = take(
    run.scope === "field"
      ? { kind: "settle", path: pathOf(run.spots[0]), ticket }
      : { kind: "settle", ticket },
  );
  demand(isCurrent === (run.phase === "current"), "onlyACurrentRunWritesItsResult");
  const before = copiesOf(errors);
  if (isCurrent) errors = written(run);
  runs = runs.map((each, at) => (at === ticket - 1 ? runIn("none") : copyOf(each)));
  demand(currentRuns() === others, "aResultEndsNoOtherRun");
  demand(
    before.every((entry) => run.judged.includes(entry.row) || hasEntry(errors, entry)),
    "aResultKeepsTheErrorsOfTheRowsItDidNotJudge",
  );
  demand(
    !isCurrent ||
      run.spots.every((at, index) => at === 0 || hasEntry(errors, { at, row: run.judged[index] })),
    "aResultStandsOnEveryRowItJudged",
  );
};

const pathsAfter = (paths: readonly string[], operation: ListOperation<number>) =>
  new Map(
    paths.flatMap((path): [string, string][] => {
      const at = keyAfter(path, list, operation, rows.length);
      return at === undefined ? [] : [[path, at]];
    }),
  );

const move = (operation: ListOperation<number>, after: number[]) => {
  const timing = timingNow();
  const step = {
    changes: timingMoved(
      timing,
      pathsAfter([...timing.fields.keys()], operation),
      pathsAfter([...timing.waiting], operation),
    ),
    current: true,
  };
  runs = runs.map((run) => ({
    ...run,
    spots: run.spots.map((spot) => (spot === 0 ? 0 : placeAfter(operation, spot))),
    judged: [...run.judged],
  }));
  waiting = inOrder(
    waiting.flatMap(({ at, row }) => {
      const to = placeAfter(operation, at);
      return to === 0 ? [] : [{ at: to, row }];
    }),
  );
  const goesOn = runs.filter(
    (run) => run.phase === "current" && (run.scope === "form" || run.spots[0] !== 0),
  ).length;
  const waits = waiting.length;
  apply(step);
  demand(currentRuns() === goesOn, "aListChangeEndsOnlyTheRunOfARowThatLeft");
  demand(waiting.length === waits, "aListChangeDropsOnlyTheDebounceOfARowThatLeft");
  const stay = errors.filter(({ row }) => after.includes(row)).length;
  errors = entriesOf(moveListKeys(list, operation, recordOf(errors), rows.length));
  demand(errors.length === stay, "aListChangeKeepsTheErrorsOfTheRowsThatStay");
  const fresh = after.indexOf(made + 1);
  demand(
    unjudgedRow(list, operation, rows.length) === (fresh === -1 ? undefined : pathOf(fresh + 1)),
    "onlyANewRowIsUnjudged",
  );
  if (fresh !== -1) made += 1;
  const changed = listAfter(rows, operation);
  demand(
    changed.length === after.length && changed.every((row, at) => row === after[at]),
    "aListChangeGivesTheRowsItNames",
  );
  const slots = slotsAfter(
    operation,
    rows.map((_row, index) => index),
  );
  demand(
    slots.length === after.length &&
      slots.every((slot, at) =>
        after[at] === made && operation.kind === "insert"
          ? slot === undefined
          : slot !== undefined && (rows[slot] === after[at] || after[at] === made),
      ),
    "aRowKeepsItsSlot",
  );
  rows = [...after];
  moves = moves === 0 ? 1 : 2;
};

const mayMove = () => moves < maxMoves;

export const insert = (at: Index) => {
  if (!mayMove() || rows.length >= maxRows || at > rows.length + 1) return;
  move({ kind: "insert", index: at - 1, item: made + 1 }, [
    ...rows.slice(0, at - 1),
    made + 1,
    ...rows.slice(at - 1),
  ]);
};

export const remove = (at: Index) => {
  if (!mayMove() || at > rows.length) return;
  move(
    { kind: "remove", index: at - 1 },
    rows.filter((_row, index) => index !== at - 1),
  );
};

export const reorder = (from: Index, onto: Index) => {
  if (!mayMove() || from === onto || from > rows.length || onto > rows.length) return;
  const others = rows.filter((_row, index) => index !== from - 1);
  move({ kind: "reorder", from: from - 1, to: onto - 1 }, [
    ...others.slice(0, onto - 1),
    rows[from - 1],
    ...others.slice(onto - 1),
  ]);
};

export const replace = (at: Index) => {
  if (!mayMove() || at > rows.length) return;
  move({ kind: "replace", index: at - 1, item: made + 1 }, rows.with(at - 1, made + 1));
};

export const everyErrorStandsOnTheRowItJudged = () =>
  errors.every(({ at, row }) => at <= rows.length && rows[at - 1] === row);

export const aCurrentRunPointsAtTheRowsItJudged = () =>
  runs.every(
    (run) =>
      run.phase !== "current" ||
      run.spots.every((spot, index) => spot === 0 || rows[spot - 1] === run.judged[index]),
  );

export const aRunLosesARowOnlyWhenTheRowLeft = () =>
  runs.every(
    (run) =>
      run.phase !== "current" ||
      run.spots.every((spot, index) => spot !== 0 || !rows.includes(run.judged[index])),
  );

export const oneCurrentFieldRunPerRow = () =>
  !fieldRunIsAt(runOf(1), runOf(2).spots[0] ?? 0) || !fieldRunIsAt(runOf(2), runOf(1).spots[0]);

export const aDebounceWaitsOnTheRowItWasSetFor = () =>
  waiting.every(({ at, row }) => at <= rows.length && rows[at - 1] === row);

export const aRowThatWaitsHasNoRunOfItsOwn = () =>
  waiting.every(({ at }) => tickets.every((ticket) => !fieldRunIsAt(runOf(ticket), at)));
