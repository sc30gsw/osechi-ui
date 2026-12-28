import type { Follow } from "#/src/internal-lists.ts";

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
  | { readonly kind: "move"; readonly fields: Follow; readonly waiting: Follow }
  | { readonly kind: "submit" }
  | { readonly kind: "submitted" }
  | { readonly kind: "set-submitting"; readonly submitting: boolean };

type TimingStep = { readonly timing: Timing; readonly current: boolean };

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

function timingWith(timing: Timing, changes: Partial<Timing>): Timing {
  return {
    issued: changes.issued ?? timing.issued,
    form: changes.form ?? timing.form,
    fields: changes.fields ?? timing.fields,
    waiting: changes.waiting ?? timing.waiting,
    submits: changes.submits ?? timing.submits,
    submitting: changes.submitting ?? timing.submitting,
  };
}

function without<Key, Value>(map: ReadonlyMap<Key, Value>, key: Key): ReadonlyMap<Key, Value> {
  const next = new Map(map);
  next.delete(key);
  return next;
}

function withoutMember<Value>(set: ReadonlySet<Value>, value: Value): ReadonlySet<Value> {
  const next = new Set(set);
  next.delete(value);
  return next;
}

function started(timing: Timing, path: string | undefined): Timing {
  const issued = timing.issued + 1;
  return path === undefined
    ? timingWith(timing, { issued, form: issued })
    : timingWith(timing, {
        issued,
        fields: new Map(timing.fields).set(path, issued),
        waiting: withoutMember(timing.waiting, path),
      });
}

function settled(timing: Timing, path: string | undefined, ticket: number): TimingStep {
  if (path === undefined) {
    return timing.form === ticket
      ? { timing: timingWith(timing, { form: 0 }), current: true }
      : { timing, current: false };
  }
  return timing.fields.get(path) === ticket
    ? { timing: timingWith(timing, { fields: without(timing.fields, path) }), current: true }
    : { timing, current: false };
}

function moved(timing: Timing, follow: Follow, followWaiting: Follow): Timing {
  const fields = Array.from(timing.fields).flatMap(([path, ticket]): [string, number][] => {
    const at = follow(path);
    return at === undefined ? [] : [[at, ticket]];
  });
  const waiting = Array.from(timing.waiting).flatMap((path) => followWaiting(path) ?? []);
  return timingWith(timing, { fields: new Map(fields), waiting: new Set(waiting) });
}

function submitted(timing: Timing): Timing {
  const submits = Math.max(timing.submits - 1, 0);
  return timingWith(timing, { submits, submitting: submits > 0 ? timing.submitting : false });
}

export function timingAfter(timing: Timing, event: TimingEvent): TimingStep {
  switch (event.kind) {
    case "start":
      return { timing: started(timing, event.path), current: true };
    case "settle":
      return settled(timing, event.path, event.ticket);
    case "wait":
      return {
        timing: timingWith(timing, {
          fields: without(timing.fields, event.path),
          waiting: new Set(timing.waiting).add(event.path),
        }),
        current: true,
      };
    case "fire":
      return timing.waiting.has(event.path)
        ? {
            timing: timingWith(timing, { waiting: withoutMember(timing.waiting, event.path) }),
            current: true,
          }
        : { timing, current: false };
    case "reset":
      return {
        timing: timingWith(timing, {
          form: 0,
          fields: new Map(),
          waiting: new Set(),
          submits: 0,
          submitting: timing.submits > 0 ? false : timing.submitting,
        }),
        current: true,
      };
    case "move":
      return { timing: moved(timing, event.fields, event.waiting), current: true };
    case "submit":
      return {
        timing: timingWith(timing, { submits: timing.submits + 1, submitting: true }),
        current: true,
      };
    case "submitted":
      return { timing: submitted(timing), current: true };
    case "set-submitting":
      return { timing: timingWith(timing, { submitting: event.submitting }), current: true };
  }
}
