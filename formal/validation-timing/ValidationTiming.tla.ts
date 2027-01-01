import { TLA } from "tla";
import { type Timing, timingAfter, type TimingEvent } from "#/packages/form/src/internal-timing.ts";

type Scope = "form" | "field";
type Phase = "unissued" | "current" | "stale" | "handling" | "done";
type Run = { scope: Scope | "none"; submit: boolean; valid: boolean; phase: Phase };
type Ticket = 1 | 2 | 3;

const tickets = [1, 2, 3] as const;
const path = "name";
const runIn = (phase: "unissued" | "done"): Run => ({
  scope: "none",
  submit: false,
  valid: false,
  phase,
});

let debounce!: boolean;
let issued!: 0 | 1 | 2 | 3;
let form = 0;
let field = 0;
let waiting = false;
let submits = 0;
let submitting = false;
let runs: Run[] = [runIn("unissued"), runIn("unissued"), runIn("unissued")];
let shown = { form: 0, field: 0 };
let answers = [0, 0, 0];
let newest = 0;
let given = [0, 0, 0];

if (issued > 1) process.exit();

const runOf = (ticket: number): Run => runs[ticket - 1];
const isCurrentOrStale = (run: Run) => run.phase === "current" || run.phase === "stale";
const isInFlight = (run: Run) => isCurrentOrStale(run) || run.phase === "handling";
const hasSettled = (run: Run) => run.phase === "done" || run.phase === "handling";
const aSubmitWaits = () => form !== 0 && runOf(form).submit;

const timingNow = (): Timing => ({
  issued,
  form,
  fields: new Map(field === 0 ? [] : [[path, field]]),
  waiting: new Set(waiting ? [path] : []),
  submits,
  submitting,
});

const aDebounceWaitsAfter = (event: TimingEvent): boolean => {
  if (event.kind === "wait") return true;
  const ends =
    event.kind === "fire" ||
    event.kind === "reset" ||
    (event.kind === "start" && event.path !== undefined);
  return waiting && !ends;
};

const take = (event: TimingEvent): boolean => {
  const waits = aDebounceWaitsAfter(event);
  const { changes, current } = timingAfter(timingNow(), event);
  if (changes.issued !== undefined) issued = changes.issued as 0 | 1 | 2 | 3;
  if (changes.form !== undefined) form = changes.form;
  if (changes.fields !== undefined) field = changes.fields.get(path) ?? 0;
  if (changes.waiting !== undefined) waiting = changes.waiting.has(path);
  if (changes.submits !== undefined) submits = changes.submits;
  if (changes.submitting !== undefined) submitting = changes.submitting;
  if (waiting !== waits) throw new Error("onlyAFireAFieldRunOrAResetEndsADebounce");
  return current;
};

const superseded = (run: Run, scope: Scope): Run =>
  run.phase === "current" && run.scope === scope
    ? { scope, submit: false, valid: false, phase: "stale" }
    : { ...run };

const begin = (scope: Scope, isSubmit: boolean, isValid: boolean) => {
  runs = runs.map((run, at) =>
    at === issued - 1
      ? { scope, submit: isSubmit, valid: isValid, phase: "current" }
      : superseded(run, scope),
  );
};

const startForm = (isSubmit: boolean, isValid: boolean) => {
  const decides = isSubmit || aSubmitWaits();
  const before = form;
  take({ kind: "start" });
  begin("form", decides, isValid);
  newest = issued;
  answers = answers.map((waitsFor, at) =>
    (at === issued - 1 && !isSubmit) || (before !== 0 && waitsFor === before) ? issued : waitsFor,
  );
};

const startField = () => {
  if (issued === 3) return;
  take({ kind: "start", path });
  begin("field", false, false);
};

const theFieldsResultGoes = () => {
  shown = { form: shown.form, field: 0 };
};

const change = () => {
  if (debounce) {
    take({ kind: "wait", path });
    runs = runs.map((run) => superseded(run, "field"));
  } else {
    if (issued === 3) return;
    startField();
  }
  theFieldsResultGoes();
};

export const validate = (isValid: boolean) => {
  if (issued === 3 || (isValid && !aSubmitWaits())) return;
  startForm(false, isValid);
};

export const validateField = () => startField();

export const submit = (isValid: boolean) => {
  if (issued === 3) return;
  const joins = aSubmitWaits();
  startForm(true, isValid);
  if (!joins) take({ kind: "submit" });
};

export const edit = () => change();

export const blur = () => change();

export const fire = () => {
  if (!waiting || issued === 3) return;
  if (!take({ kind: "fire", path })) throw new Error("aWaitingDebounceFires");
  startField();
  theFieldsResultGoes();
};

export const arrive = (ticket: Ticket) => {
  const run = runOf(ticket);
  if (!isCurrentOrStale(run)) return;
  const newerForm = form === ticket ? 0 : form;
  const isCurrent = take(
    run.scope === "form" ? { kind: "settle", ticket } : { kind: "settle", path, ticket },
  );
  if (isCurrent) {
    shown =
      run.scope === "form"
        ? { form: ticket, field: shown.field }
        : { form: shown.form, field: ticket };
  }
  const handles = run.submit && isCurrent && run.valid;
  if (run.submit && !handles) take({ kind: "submitted" });
  const next: Run = handles ? { ...run, phase: "handling" } : runIn("done");
  runs = runs.map((each, at) => (at === ticket - 1 ? { ...next } : { ...each }));
  given = given.map((had, at) =>
    answers[at] !== ticket || newerForm !== 0 ? had : newest === 0 ? ticket : newest,
  );
  answers = answers.map((waitsFor) => (waitsFor === ticket ? newerForm : waitsFor));
};
TLA.fair(arrive);

export const handled = (ticket: Ticket) => {
  const run = runOf(ticket);
  if (run.phase !== "handling") return;
  if (run.submit) take({ kind: "submitted" });
  runs = runs.map((each, at) => (at === ticket - 1 ? runIn("done") : { ...each }));
};
TLA.fair(handled);

export const reset = () => {
  take({ kind: "reset" });
  runs = runs.map((run) => {
    const stale = superseded(superseded(run, "form"), "field");
    return run.submit ? { ...stale, submit: false, valid: false } : { ...stale };
  });
  shown = { form: 0, field: 0 };
  newest = 0;
};

export const theKernelWaitsExactlyForTheCurrentRuns = () =>
  tickets.every(
    (ticket) => (runOf(ticket).phase === "current") === (form === ticket || field === ticket),
  );

export const validatingIffACurrentRunIsUnsettled = () =>
  (form !== 0 || field !== 0) === runs.some((run) => run.phase === "current");

export const submittingIffASubmitIsInFlight = () =>
  submitting === runs.some((run) => run.submit && isInFlight(run));

export const theSubmitsInFlightAreCounted = () =>
  submits === runs.filter((run) => run.submit && isInFlight(run)).length;

export const aDebounceWaitsOnlyWhenOneIsSet = () => !waiting || debounce;

export const aFieldThatWaitsHasNoRunAndShowsNoResultOfOne = () =>
  !waiting || (field === 0 && shown.field === 0);

export const anAnswerComesFromAFormValidationInFlight = () =>
  tickets.every((ticket) => {
    const waitsFor = answers[ticket - 1];
    if (waitsFor === 0) return true;
    const run = runOf(waitsFor);
    return waitsFor >= ticket && run.scope === "form" && isCurrentOrStale(run);
  });

export const theNewestIsTheFormValidationInFlight = () => form === 0 || newest === form;

type Before = {
  form: number;
  submits: number;
  runs: Run[];
  shown: { form: number; field: number };
  answers: number[];
  newest: number;
};

export const aStaleResultNeverWrites = TLA.always(
  (before: Before) =>
    (shown.form === before.shown.form ||
      shown.form === 0 ||
      before.runs[shown.form - 1].phase === "current") &&
    (shown.field === before.shown.field ||
      shown.field === 0 ||
      before.runs[shown.field - 1].phase === "current"),
);

export const aCurrentResultWrites = TLA.always((before: Before) =>
  before.runs.every(
    (run, at) =>
      run.phase !== "current" ||
      !hasSettled(runs[at]) ||
      (run.scope === "form" ? shown.form : shown.field) === at + 1,
  ),
);

export const aSupersededValidationIsAnsweredByTheNewest = TLA.always(
  (before: Before) =>
    before.form === 0 ||
    form <= before.form ||
    before.answers.every((waitedFor, at) => waitedFor !== before.form || answers[at] === form),
);

export const onlyANewerValidationMovesAnAnswer = TLA.always((before: Before) =>
  before.answers.every(
    (waitedFor, at) =>
      waitedFor === 0 ||
      answers[at] === 0 ||
      answers[at] === waitedFor ||
      (answers[at] === form &&
        answers[at] > waitedFor &&
        (waitedFor === before.form || runOf(waitedFor).phase === "done")),
  ),
);

export const anAnswerIsTheNewestResultElseItsOwn = TLA.always((before: Before) =>
  before.answers.every(
    (waitedFor, at) =>
      waitedFor === 0 ||
      answers[at] !== 0 ||
      (given[at] === (before.newest === 0 ? waitedFor : before.newest) &&
        hasSettled(runOf(given[at]))),
  ),
);

export const anAnswerLandsOnlyOnceTheRunItWaitsForHasSettled = TLA.always((before: Before) =>
  before.answers.every(
    (waitedFor, at) => waitedFor === 0 || answers[at] !== 0 || hasSettled(runOf(waitedFor)),
  ),
);

export const aSubmitSucceedsOnlyWhenItsValidationIsValidAndCurrent = TLA.always((before: Before) =>
  before.runs.every(
    (run, at) =>
      runs[at].phase !== "handling" ||
      run.phase === "handling" ||
      (run.phase === "current" && run.submit && run.valid),
  ),
);

export const aSubmitEndsOnlyOnceItIsDecidedOrReset = TLA.always(
  (before: Before) =>
    submits >= before.submits ||
    newest === 0 ||
    before.runs.some(
      (run, at) =>
        run.submit &&
        runs[at].phase === "done" &&
        (run.phase === "handling" || (run.phase === "current" && !run.valid)),
    ),
);

const theFirstIsAnswered = () => answers[0] === 0;
const theSecondIsAnswered = () => answers[1] === 0;
const theThirdIsAnswered = () => answers[2] === 0;

export const theFirstValidationIsAnswered = TLA.leadsTo(
  () => !theFirstIsAnswered(),
  theFirstIsAnswered,
);

export const theSecondValidationIsAnswered = TLA.leadsTo(
  () => !theSecondIsAnswered(),
  theSecondIsAnswered,
);

export const theThirdValidationIsAnswered = TLA.leadsTo(
  () => !theThirdIsAnswered(),
  theThirdIsAnswered,
);

const nothingSubmits = () => !submitting;

export const submittingReturnsToFalse = TLA.leadsTo(() => !nothingSubmits(), nothingSubmits);
