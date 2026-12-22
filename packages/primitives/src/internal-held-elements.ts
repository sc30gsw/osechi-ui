import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  from,
  getOwner,
  isDisposed,
  mapArray,
  onSettled,
  type Owner,
  runWithOwner,
} from "solid-js";
import type { RefSetter } from "#/src/types.ts";

/**
 * What one ref call holds. With a `branch`, the owner the ref was called in, the hold ends when the
 * run of that owner is over: the owner is disposed, or it runs again. With none, as in an event
 * handler or an effect callback, it ends at the next call with none, since nothing else tells that
 * its element has gone.
 */
type Hold<E extends Element> = { readonly element: E; readonly branch: Owner | null };

/**
 * The elements a ref is on, in the order of its latest call that still holds, once each. An
 * element is listed while any call holds it, so the list never drops one that a branch hands to
 * the next in one flush. The last one is the element for a primitive that works on a single one.
 */
export type HeldElements<E extends Element> = Accessor<readonly E[]>;

function withOneBranchless<E extends Element>(holds: readonly Hold<E>[]): readonly Hold<E>[] {
  const latest = holds.findLast((hold) => !hold.branch);
  return holds.filter((hold) => hold.branch || hold === latest);
}

function elementsHeld<E extends Element>(holds: readonly Hold<E>[]): readonly E[] {
  return [...new Set(holds.map((hold) => hold.element).toReversed())].toReversed();
}

/**
 * Runs `over` once the current run of the current owner ends. `onCleanup` throws in a ref callback
 * and in `onSettled`. The iterator of `from` ends with its owner too, and in a scope that takes no
 * cleanup, or with no owner, it does nothing. Called while the owner runs, it ends as soon as the
 * owner starts to run again, which can be before the page shows that run. Called later, it ends
 * when the page does.
 */
function whenThisRunIsOver(over: () => void): void {
  from(() => over)[Symbol.asyncIterator]();
}

/** Runs `found` when the current owner takes no cleanup: there `onSettled` calls back unowned. */
function whenNoCleanupIsTaken(found: () => void): void {
  onSettled(() => {
    if (!getOwner()) found();
  });
}

/**
 * A ref that can be on several elements at once, and the elements it is on. Each ref call holds its
 * element on its own, as `Hold` says. Nothing is held once the owner that calls this is disposed.
 */
export function createHeldElements<E extends Element>(): [
  ref: RefSetter<E>,
  elements: HeldElements<E>,
] {
  const [holds, setHolds] = createSignal<readonly Hold<E>[]>([], { ownedWrite: true });
  const overBeforeItsEffect = new WeakSet<Hold<E>>();
  const watched = mapArray(holds, (hold) => {
    const { element, branch } = hold;
    const letGo = () => {
      setHolds((all) => all.filter((each) => each !== hold));
    };
    const loseBranch = () => {
      setHolds((all) =>
        withOneBranchless(all.map((each) => (each === hold ? { element, branch: null } : each))),
      );
    };
    createEffect(
      () => undefined,
      () => {
        if (!branch) return;
        if (overBeforeItsEffect.has(hold) || isDisposed(branch)) {
          letGo();
          return;
        }
        runWithOwner(branch, () => {
          whenThisRunIsOver(letGo);
          whenNoCleanupIsTaken(loseBranch);
        });
      },
    );
  });
  createEffect(watched, () => undefined);
  return [
    (element) => {
      const hold: Hold<E> = { element, branch: getOwner() };
      whenThisRunIsOver(() => overBeforeItsEffect.add(hold));
      setHolds((all) => withOneBranchless([...all, hold]));
    },
    createMemo(() => elementsHeld(holds())),
  ];
}
