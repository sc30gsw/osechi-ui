import { radiosNamedAlike } from "#/src/radios-named-alike.ts";

export function undoEarlyPress(input: HTMLInputElement): void {
  if (input.checked === input.defaultChecked) return;
  if (input.type !== "radio") {
    input.checked = input.defaultChecked;
    return;
  }
  if (!input.checked) return;
  for (const radio of radiosNamedAlike(input, 'input[type="radio"]')) {
    radio.checked = radio.defaultChecked;
  }
}
