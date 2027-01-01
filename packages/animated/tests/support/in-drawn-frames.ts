import { drawnUntil } from "../../../core/drawn-until.ts";

function passes(check: () => void): boolean {
  try {
    check();
    return true;
  } catch {
    return false;
  }
}

/** Waits until `check` passes, and counts the frames that the browser draws, so a browser that draws its first frame late fails nothing. */
export async function inDrawnFrames(check: () => void): Promise<void> {
  await drawnUntil(() => passes(check), "the check still failed").catch(check);
}

/** Waits until `property` of `element` starts to change, and puts the change at `time` milliseconds. */
export async function putAt(element: HTMLElement, property: string, time: number): Promise<void> {
  const changes = () =>
    element
      .getAnimations()
      .filter(
        (change) => change instanceof CSSTransition && change.transitionProperty === property,
      );
  await drawnUntil(() => changes().length > 0, `${property} still stood`);
  for (const change of changes()) {
    change.currentTime = time;
  }
}
