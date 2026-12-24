import { getRequestEvent, isServer } from "@solidjs/web";

export function pageHasParameter(name: string): boolean {
  const url = isServer ? getRequestEvent()?.request.url : globalThis.location?.href;
  return url !== undefined && new URL(url, "http://localhost").searchParams.has(name);
}
