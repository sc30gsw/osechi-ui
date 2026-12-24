import { type Accessor, createMemo, untrack } from "solid-js";
import { createStateCommand } from "#/src/internal-command.ts";
import { createValue } from "#/src/internal-value.ts";

type Request<T> = { readonly value: T; readonly controlled: boolean };

type Settled<T> = {
  readonly request: Request<T> | undefined;
  readonly controlled: boolean;
  readonly inside: T;
  /** The value before `settle` looked at it. */
  readonly given: T;
  readonly shown: T;
};

type Controllable<T> = {
  settled: Accessor<Settled<T>>;
  request: (decide: (staged: T) => T) => void;
};

export function createControllable<T>(options: {
  value: Accessor<T | undefined>;
  first: () => T;
  settle?: (value: T) => T;
  onChange: (value: T) => void;
}): Controllable<T> {
  const latest = createValue<Request<T> | undefined>(undefined);
  const insideAfter = (last: Settled<T> | undefined, request: Request<T> | undefined): T => {
    if (last === undefined) return options.first();
    const isNew = request !== undefined && request !== last.request && !request.controlled;
    return isNew ? request.value : last.inside;
  };
  const settled = createMemo<Settled<T>>((last) => {
    const request = latest.get();
    const outside = options.value();
    const controlled = outside !== undefined;
    const inside = insideAfter(last, request);
    const given = controlled ? outside : inside;
    const shown = options.settle ? options.settle(given) : given;
    return { request, controlled, inside: controlled ? inside : shown, given, shown };
  });
  return {
    settled,
    request: createStateCommand(
      (decide: (staged: T) => T) =>
        untrack(() => {
          const { controlled, shown } = settled();
          const update = latest.update((staged) => {
            const earlier = staged === latest.get() ? undefined : staged;
            const next = decide(earlier ? earlier.value : shown);
            const repeats = earlier
              ? Object.is(earlier.value, next)
              : !controlled && Object.is(shown, next);
            return repeats ? staged : { value: next, controlled };
          });
          if (update.changed && update.value) options.onChange(update.value.value);
        }),
      () => undefined,
    ),
  };
}
