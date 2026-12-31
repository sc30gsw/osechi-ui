import { DelegatedEvents } from "@solidjs/web";

type Handled = Event;

type BoundPair = readonly [(first: unknown, event?: Handled) => void, unknown];

export const isEvent = (given: unknown): given is Event =>
  typeof given === "object" && given !== null && "currentTarget" in given;

export function callHandlerWith(handler: unknown, given: readonly unknown[]): void {
  const [event] = given;
  if (typeof handler === "function") handler(...given);
  else if (isEvent(event)) callHandler(handler, event);
}

export function callHandler(
  handler: unknown,
  event: Handled,
  delegated = DelegatedEvents.has(event.type),
): void {
  if (typeof handler === "function") {
    (handler as (event: Handled) => void)(event);
    return;
  }
  if (!Array.isArray(handler) || typeof handler[0] !== "function") return;
  const pair = handler as unknown as BoundPair;
  if (delegated && pair[1] === undefined) pair[0](event);
  else pair[0](pair[1], event);
}
