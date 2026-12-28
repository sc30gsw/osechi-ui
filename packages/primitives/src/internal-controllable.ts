import { type Accessor, createEffect, createMemo, latest, untrack } from "solid-js";
import { createUntrackedCommand } from "#/src/internal-command.ts";
import { createValue } from "#/src/internal-value.ts";

type Request<T> = { readonly value: T };

type Settled<T> = {
  readonly controlled: boolean;
  readonly unsettled: T;
  readonly shown: T;
};

type Controllable<T> = {
  shown: Accessor<T>;
  request: (decide: (staged: T) => T) => void;
};

export function createControllable<T>(options: {
  value: Accessor<T | undefined>;
  first: () => T;
  settle?: (value: T) => T;
  onChange: (value: T) => void;
}): Controllable<T> {
  const first = createMemo<{ value: T }>((last) => last ?? { value: options.first() });
  const inside = createValue<Request<T> | undefined>(undefined);
  const asked = createValue<Request<T> | undefined>(undefined);
  const onPage: { correction?: { of: Request<T> | undefined; to: T } } = {};
  const insideNow = (): T => {
    const request = inside.get();
    const start = first();
    const { correction } = onPage;
    if (correction && correction.of === request) return correction.to;
    return (request ?? start).value;
  };
  const settled = createMemo<Settled<T>>((last) => {
    const held = insideNow();
    const outside = options.value();
    const unsettled = outside === undefined ? held : outside;
    const shown = options.settle ? options.settle(unsettled) : unsettled;
    const isUnchanged =
      last !== undefined &&
      last.controlled &&
      outside !== undefined &&
      Object.is(last.unsettled, unsettled) &&
      Object.is(last.shown, shown);
    return isUnchanged ? last : { controlled: outside !== undefined, unsettled, shown };
  });
  if (options.settle) {
    createEffect(settled, ({ controlled, unsettled, shown }) => {
      if (Object.is(unsettled, shown)) return;
      if (!controlled) onPage.correction = { of: untrack(inside.get), to: shown };
      untrack(() => options.onChange(shown));
    });
  }
  return {
    shown: createMemo(() => settled().shown),
    request: createUntrackedCommand((decide: (staged: T) => T) => {
      settled();
      const { controlled, shown } = latest(settled);
      const slot = controlled ? asked : inside;
      const update = slot.update((staged) => {
        const earlier = staged === latest(slot.get) ? undefined : staged;
        const next = decide(earlier ? earlier.value : shown);
        const repeats = earlier
          ? Object.is(earlier.value, next)
          : !controlled && Object.is(latest(insideNow), next);
        return repeats ? staged : { value: next };
      });
      if (update.changed && update.value) options.onChange(update.value.value);
    }),
  };
}
