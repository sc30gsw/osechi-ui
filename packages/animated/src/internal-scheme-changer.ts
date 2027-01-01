import { growTheNewPageFrom, middleOf } from "#/src/internal-circle.ts";
import { createCoveredPresses } from "#/src/internal-covered-presses.ts";

export function createSchemeChanger(toggle: () => void) {
  const presses = createCoveredPresses();
  let newest: ViewTransition | undefined;
  return (button: HTMLElement, click: MouseEvent, duration: number): void => {
    const middle = middleOf(button);
    presses.cover(button, click);
    const transition = document.startViewTransition(toggle);
    newest = transition;
    const end = () => {
      if (transition === newest) presses.uncover();
    };
    transition.ready.then(
      () => growTheNewPageFrom(middle, duration),
      () => undefined,
    );
    transition.finished.then(end, end);
  };
}
