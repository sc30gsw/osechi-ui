export const isElement = (target: EventTarget | null): target is Element =>
  target !== null && "closest" in target;
