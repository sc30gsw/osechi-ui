export function callHandler(handler: unknown, event: MouseEvent): void {
  if (typeof handler === "function") {
    (handler as (event: MouseEvent) => void)(event);
    return;
  }
  if (Array.isArray(handler) && typeof handler[0] === "function") {
    (handler[0] as (data: unknown, event: MouseEvent) => void)(handler[1], event);
  }
}
