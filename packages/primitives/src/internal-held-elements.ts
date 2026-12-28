import { from, getOwner, isDisposed, onSettled, type Owner, runWithOwner } from "solid-js";

type Hold<E extends Element> = { readonly element: E };

function whenThisRunIsOver(over: () => void): void {
  from(() => over)[Symbol.asyncIterator]();
}

export function whenThePageShowsThis(shown: () => void): void {
  runWithOwner(null, () => onSettled(() => runWithOwner(null, shown)));
}

function whenNoCleanupIsTaken(branch: Owner, found: () => void): void {
  runWithOwner(branch, () =>
    onSettled(() => {
      if (!getOwner()) found();
    }),
  );
}

/**
 * A ref that can be on several elements at once. `hold` is called when an element gets its first
 * holder, and `letGo` once the page shows that it has none, so an element that one branch hands to
 * the next in one update is not let go between them. A call under an owner that takes a cleanup
 * holds its element until the run of that owner is over. A call under none, as in an event handler
 * or an effect callback, holds it until the next such call.
 *
 * `hold` runs inside the ref call and nothing here is reactive, so an update that waits for an
 * answer holds back no element of another. It can get an element the page does not show yet. A
 * `shown` given with a call runs once the page shows the update that made the call, unless that
 * call holds its element no more.
 */
export function createHeldElements<E extends Element>(
  hold: (element: E) => void,
  letGo: (element: E) => void,
): (element: E, shown?: () => void) => void {
  const holds = new Map<E, Set<Hold<E>>>();
  const state: { branchless?: Hold<E>; unproven: [hold: Hold<E>, branch: Owner][] } = {
    unproven: [],
  };
  const release = (ended: Hold<E>) => {
    const { element } = ended;
    const holders = holds.get(element);
    if (!holders?.delete(ended) || holders.size > 0) return;
    whenThePageShowsThis(() => {
      if (holds.get(element)?.size !== 0) return;
      holds.delete(element);
      letGo(element);
    });
  };
  const holdWithNoBranch = (latest: Hold<E>) => {
    if (state.branchless) release(state.branchless);
    state.branchless = latest;
  };
  const proveBranches = () => {
    for (const [each, branch] of state.unproven.splice(0)) {
      if (isDisposed(branch)) release(each);
      else whenNoCleanupIsTaken(branch, () => holdWithNoBranch(each));
    }
  };
  return (element, shown) => {
    const call: Hold<E> = { element };
    const holders = holds.get(element);
    if (holders) holders.add(call);
    else {
      holds.set(element, new Set([call]));
      hold(element);
    }
    if (shown) {
      whenThePageShowsThis(() => {
        if (holds.get(element)?.has(call)) shown();
      });
    }
    const branch = getOwner();
    if (!branch) {
      holdWithNoBranch(call);
      return;
    }
    whenThisRunIsOver(() => release(call));
    state.unproven.push([call, branch]);
    whenThePageShowsThis(proveBranches);
  };
}
