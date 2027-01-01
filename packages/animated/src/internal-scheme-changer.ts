import { flush, onCleanup } from "solid-js";
import { growTheNewPageFrom, middleOf } from "#/src/internal-circle.ts";
import { handOnPressesOver } from "#/src/internal-covered-presses.ts";
import {
  handsPressOn,
  noSchemeChange,
  type SchemeChange,
  schemeChangeAfter,
  type SchemeChangeEvent,
} from "#/src/internal-scheme-change.ts";

export function createSchemeChanger(toggle: () => void) {
  let change: SchemeChange = noSchemeChange;
  let newest: ViewTransition | undefined;
  let stopListening: (() => void) | undefined;
  const take = (event: SchemeChangeEvent) => (change = schemeChangeAfter(change, event));
  onCleanup(() => stopListening?.());
  return (button: HTMLElement, duration: number): void => {
    const middle = middleOf(button);
    stopListening ??= handOnPressesOver(button, (place) => handsPressOn(change, place));
    take("press");
    const transition = document.startViewTransition(() => {
      take("capture");
      toggle();
      flush();
    });
    newest = transition;
    const end = () => {
      if (transition !== newest) return;
      take("end");
      stopListening?.();
      stopListening = undefined;
    };
    transition.ready.then(
      () => growTheNewPageFrom(middle, duration),
      () => undefined,
    );
    transition.finished.then(end, end);
  };
}
