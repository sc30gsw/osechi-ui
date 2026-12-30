import type { Places } from "#/src/internal-lists.ts";

export type Timing = {
  readonly issued: number;
  readonly form: number;
  readonly fields: ReadonlyMap<string, number>;
  readonly waiting: ReadonlySet<string>;
  readonly submits: number;
  readonly submitting: boolean;
};

export type TimingEvent =
  | { readonly kind: "start"; readonly path?: string }
  | { readonly kind: "settle"; readonly path?: string; readonly ticket: number }
  | { readonly kind: "wait"; readonly path: string }
  | { readonly kind: "fire"; readonly path: string }
  | { readonly kind: "reset" }
  | { readonly kind: "submit" }
  | { readonly kind: "submitted" }
  | { readonly kind: "set-submitting"; readonly submitting: boolean };

type TimingStep = { readonly changes: Partial<Timing>; readonly current: boolean };

export function idleTiming(): Timing {
  return {
    issued: 0,
    form: 0,
    fields: new Map(),
    waiting: new Set(),
    submits: 0,
    submitting: false,
  };
}

function without<Value>(map: ReadonlyMap<string, Value>, key: string): ReadonlyMap<string, Value> {
  return new Map(Array.from(map).filter(([each]) => each !== key));
}

function withoutMember(set: ReadonlySet<string>, member: string): ReadonlySet<string> {
  return new Set(Array.from(set).filter((each) => each !== member));
}

function started(timing: Timing, path: string | undefined): Partial<Timing> {
  const issued = timing.issued + 1;
  return path === undefined
    ? { issued, form: issued }
    : {
        issued,
        fields: new Map(Array.from(timing.fields).concat([[path, issued]])),
        waiting: withoutMember(timing.waiting, path),
      };
}

function settled(timing: Timing, path: string | undefined, ticket: number): TimingStep {
  if (path === undefined) {
    return timing.form === ticket
      ? { changes: { form: 0 }, current: true }
      : { changes: {}, current: false };
  }
  return timing.fields.get(path) === ticket
    ? { changes: { fields: without(timing.fields, path) }, current: true }
    : { changes: {}, current: false };
}

export function timingMoved(
  timing: Timing,
  fieldPlaces: Places,
  waitingPlaces: Places,
): Partial<Timing> {
  return {
    fields: new Map(
      Array.from(fieldPlaces).flatMap(([path, at]): [string, number][] => {
        const ticket = timing.fields.get(path);
        return ticket === undefined ? [] : [[at, ticket]];
      }),
    ),
    waiting: new Set(waitingPlaces.values()),
  };
}

function submitted(timing: Timing): Partial<Timing> {
  const submits = Math.max(timing.submits - 1, 0);
  return { submits, submitting: submits > 0 ? timing.submitting : false };
}

export function timingAfter(timing: Timing, event: TimingEvent): TimingStep {
  switch (event.kind) {
    case "start":
      return { changes: started(timing, event.path), current: true };
    case "settle":
      return settled(timing, event.path, event.ticket);
    case "wait":
      return {
        changes: {
          fields: without(timing.fields, event.path),
          waiting: new Set(Array.from(timing.waiting).concat(event.path)),
        },
        current: true,
      };
    case "fire":
      return timing.waiting.has(event.path)
        ? { changes: { waiting: withoutMember(timing.waiting, event.path) }, current: true }
        : { changes: {}, current: false };
    case "reset":
      return {
        changes: {
          form: 0,
          fields: new Map(),
          waiting: new Set(),
          submits: 0,
          submitting: timing.submits > 0 ? false : timing.submitting,
        },
        current: true,
      };
    case "submit":
      return { changes: { submits: timing.submits + 1, submitting: true }, current: true };
    case "submitted":
      return { changes: submitted(timing), current: true };
    case "set-submitting":
      return { changes: { submitting: event.submitting }, current: true };
  }
}
