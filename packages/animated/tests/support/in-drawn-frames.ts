import { drawnUntil } from "../../../core/drawn-until.ts";

function passes(check: () => void): boolean {
  try {
    check();
    return true;
  } catch {
    return false;
  }
}

export async function inDrawnFrames(check: () => void): Promise<void> {
  await drawnUntil(() => passes(check), "the check still failed").catch(check);
}

export async function putTransitionAt(
  element: HTMLElement,
  property: string,
  time: number,
): Promise<void> {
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
