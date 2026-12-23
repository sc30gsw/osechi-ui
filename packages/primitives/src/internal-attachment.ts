import { createEffect, createMemo, createSignal } from "solid-js";
import { type LiveConfig, sameValue } from "#/src/internal-equal.ts";
import { createHeldElements } from "#/src/internal-held-elements.ts";
import type { RefSetter } from "#/src/types.ts";

export type Attach<Args extends unknown[]> = (...args: Args) => () => void;

export function createAttachment(attach: Attach<[]>): void;
export function createAttachment<C>(
  attach: Attach<[config: C]>,
  config: LiveConfig<C | undefined>,
): void;
export function createAttachment<C>(
  ...args: [attach: Attach<[]>] | [attach: Attach<[config: C]>, config: LiveConfig<C | undefined>]
): void {
  if (args.length === 1) {
    createEffect(
      () => undefined,
      () => args[0](),
    );
    return;
  }
  const current = createMemo<C | undefined>(args[1], { equals: sameValue });
  createEffect(current, (value) => (value === undefined ? undefined : args[0](value)));
}

type Attachments<E extends Element> = {
  readonly started: () => boolean;
  readonly add: (element: E) => void;
  readonly remove: (element: E) => void;
  readonly replaceFailingInOwner: (last: E | undefined, next: E | undefined) => void;
};

function createAttachments<E extends Element, C>(
  attach: Attach<[element: E, config: C]>,
  config: LiveConfig<C | undefined>,
): Attachments<E> {
  const detaches = new Map<E, (() => void) | undefined>();
  const state: {
    started: boolean;
    attachTo?: (element: E) => () => void;
    failed?: { error: unknown };
  } = { started: false };
  const [failures, setFailures] = createSignal(0);
  const detachAll = () => {
    const thrown: { first?: { error: unknown } } = {};
    for (const [element, detach] of detaches) {
      detaches.set(element, undefined);
      try {
        detach?.();
      } catch (error) {
        thrown.first ??= { error };
      }
    }
    if (thrown.first) throw thrown.first.error;
  };
  createAttachment<{ given: C | undefined; failures: number }>(
    ({ given }) => {
      state.started = true;
      const { failed } = state;
      state.failed = undefined;
      if (failed) throw failed.error;
      if (given === undefined) return () => undefined;
      const attachTo = (element: E) => attach(element, given);
      state.attachTo = attachTo;
      for (const element of detaches.keys()) detaches.set(element, attachTo(element));
      return () => {
        state.attachTo = undefined;
        detachAll();
      };
    },
    () => ({ given: config(), failures: failures() }),
  );
  const add = (element: E) => {
    detaches.set(element, state.attachTo?.(element));
  };
  const remove = (element: E) => {
    const detach = detaches.get(element);
    detaches.delete(element);
    detach?.();
  };
  const failInOwner = (run: () => void) => {
    try {
      run();
    } catch (error) {
      if (state.failed) return;
      state.failed = { error };
      setFailures((count) => count + 1);
    }
  };
  return {
    started: () => state.started,
    add,
    remove,
    replaceFailingInOwner: (last, next) => {
      if (last) failInOwner(() => remove(last));
      if (!next) return;
      detaches.set(next, undefined);
      failInOwner(() => add(next));
    },
  };
}

/**
 * Attaches to the element that the page got last through the ref, while `config` is defined. An
 * element the ref gets before the owner's effects run is attached by them. A later one waits until
 * the page shows it, so an update that waits for an answer takes nothing from the element still on
 * the page. An error thrown then, by `attach` or by the detach of the element before, is thrown
 * again in the owner's effects, so the `<Errored>` around the owner gets it, and its `reset`
 * attaches again. When both throw, the `<Errored>` gets the detach error, and the attach error
 * after its `reset`.
 */
export function createElementAttachmentWhen<E extends Element, C>(
  attach: Attach<[element: E, config: C]>,
  config: LiveConfig<C | undefined>,
): RefSetter<E> {
  const attachments = createAttachments(attach, config);
  const latest: { element?: E } = {};
  const moveTo = (next: E | undefined) => {
    const { element } = latest;
    if (element === next) return;
    latest.element = next;
    attachments.replaceFailingInOwner(element, next);
  };
  const hold = createHeldElements<E>(
    () => undefined,
    (element) => {
      if (latest.element === element) moveTo(undefined);
    },
  );
  return (element) => {
    if (attachments.started()) {
      hold(element, () => moveTo(element));
      return;
    }
    moveTo(element);
    hold(element);
  };
}

export function createElementAttachment<E extends Element, C>(
  attach: Attach<[element: E, config: C]>,
  config: LiveConfig<C>,
): RefSetter<E> {
  return createElementAttachmentWhen<E, { given: C }>(
    (element, { given }) => attach(element, given),
    () => ({ given: config() }),
  );
}

export function createEachElementAttachment<E extends Element, C>(
  attach: Attach<[element: E, config: C]>,
  config: LiveConfig<C>,
): RefSetter<E> {
  const attachments = createAttachments(attach, config);
  const hold = createHeldElements<E>(attachments.add, attachments.remove);
  return (element) => hold(element);
}
