import type { Children, Fixture, Props } from "#/spec/format.ts";
import { unbuilt } from "#/spec/fixtures.ts";

export const plain = (props: Props = {}, children: Children = "Body"): Fixture =>
  unbuilt("Modal", { label: "Dialog", opened: true, ...props }, children);

export const isOpen = (element: Element | undefined) => element?.matches(":popover-open") === true;

export const pause = (duration = 150) => new Promise((done) => setTimeout(done, duration));

export function escape(
  target: EventTarget = document.activeElement ?? document.body,
  init = {},
): Event {
  const event = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

export function press(target: Element): void {
  const { left, top } = target.getBoundingClientRect();
  const at = {
    bubbles: true,
    cancelable: true,
    composed: true,
    button: 0,
    isPrimary: true,
    clientX: left + 2,
    clientY: top + 2,
  };
  target.dispatchEvent(new PointerEvent("pointerdown", at));
  target.dispatchEvent(new PointerEvent("pointerup", at));
  target.dispatchEvent(new MouseEvent("click", at));
}

export const focused = () => document.activeElement;

export const scrollLocked = () =>
  [document.documentElement, document.body].some((node) =>
    ["hidden", "clip"].includes(getComputedStyle(node).overflowY),
  );
