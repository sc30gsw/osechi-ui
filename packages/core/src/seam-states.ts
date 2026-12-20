export function idToldTheSdk(styled: unknown, component: unknown): unknown {
  return styled ?? component;
}

export function idOnThePart(styled: unknown, component: unknown, sdk: unknown): unknown {
  return styled ?? component ?? sdk;
}

export function classOnThePart(styled: unknown): unknown {
  return styled;
}

export function hearsHandler(isSdk: boolean, defaultPrevented: boolean, stopped: boolean): boolean {
  return !stopped && !(isSdk && defaultPrevented);
}

export function stopsDispatch(before: boolean, after: boolean): boolean {
  return !before && after;
}
