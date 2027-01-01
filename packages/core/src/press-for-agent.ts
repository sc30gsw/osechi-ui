import { flush } from "solid-js";

export function pressForAgent(element: HTMLElement): void {
  element.click();
  flush();
}
