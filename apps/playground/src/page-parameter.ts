import { getRequestEvent, isServer } from "@solidjs/web";

function pageParameters(): URLSearchParams {
  const url = isServer ? getRequestEvent()?.request.url : globalThis.location?.href;
  return url === undefined ? new URLSearchParams() : new URL(url, "http://localhost").searchParams;
}

export function pageHasParameter(name: string): boolean {
  return pageParameters().has(name);
}

export function pageParameterValues(name: string): string[] {
  return pageParameters().getAll(name);
}
