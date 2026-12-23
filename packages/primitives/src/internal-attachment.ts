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
};

function createAttachments<E extends Element, C>(
  attach: Attach<[element: E, config: C]>,
  config: LiveConfig<C | undefined>,
): Attachments<E> {
  const detaches = new Map<E, (() => void) | undefined>();
  const state: { started: boolean; attachTo?: (element: E) => () => void } = { started: false };
  createAttachment<{ given: C | undefined }>(
    ({ given }) => {
      state.started = true;
      if (given === undefined) return () => undefined;
      const attachTo = (element: E) => attach(element, given);
      state.attachTo = attachTo;
      for (const element of detaches.keys()) detaches.set(element, attachTo(element));
      return () => {
        state.attachTo = undefined;
        for (const [element, detach] of detaches) {
          detach?.();
          detaches.set(element, undefined);
        }
      };
    },
    () => ({ given: config() }),
  );
  return {
    started: () => state.started,
    add: (element) => {
      detaches.set(element, state.attachTo?.(element));
    },
    remove: (element) => {
      detaches.get(element)?.();
      detaches.delete(element);
    },
  };
}

function createThrowInOwner(): (run: () => void) => void {
  const [failure, setFailure] = createSignal<{ error: unknown } | undefined>(undefined);
  createEffect(failure, (failed) => {
    if (failed) throw failed.error;
  });
  return (run) => {
    try {
      run();
    } catch (error) {
      setFailure({ error });
    }
  };
}

/**
 * Attaches to the element that the page got last through the ref, while `config` is defined. An
 * element the ref gets before the owner's effects run is attached by them. A later one waits until
 * the page shows it, so an update that waits for an answer takes nothing from the element still on
 * the page. An error that `attach` throws then reaches the `<Errored>` around the owner, as one it
 * throws in the owner's effects does.
 */
export function createElementAttachmentWhen<E extends Element, C>(
  attach: Attach<[element: E, config: C]>,
  config: LiveConfig<C | undefined>,
): RefSetter<E> {
  const attachments = createAttachments(attach, config);
  const throwInOwner = createThrowInOwner();
  const latest: { element?: E } = {};
  const moveTo = (next: E | undefined) => {
    if (latest.element === next) return;
    if (latest.element) attachments.remove(latest.element);
    latest.element = next;
    if (next) attachments.add(next);
  };
  const hold = createHeldElements<E>(
    () => undefined,
    (element) => {
      if (latest.element === element) moveTo(undefined);
    },
  );
  return (element) => {
    if (attachments.started()) {
      hold(element, () => throwInOwner(() => moveTo(element)));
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
