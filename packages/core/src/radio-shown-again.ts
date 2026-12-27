import { radiosNamedAlike } from "#/src/radios-named-alike.ts";

export const showsItsStateAgain = new WeakMap<HTMLInputElement, () => void>();

export function showEveryRadioAgain(pressed: HTMLInputElement): void {
  for (const radio of radiosNamedAlike(pressed, 'input[type="radio"]')) {
    showsItsStateAgain.get(radio)?.();
  }
}
