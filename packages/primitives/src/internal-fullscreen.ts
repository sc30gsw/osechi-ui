import type { BrowserCallback } from "#/src/internal-browser-value.ts";

const elementNames = [
  "fullscreenElement",
  "webkitFullscreenElement",
  "mozFullScreenElement",
  "msFullscreenElement",
] as const;

const enterNames = [
  "requestFullscreen",
  "msRequestFullscreen",
  "webkitEnterFullscreen",
  "webkitRequestFullscreen",
  "mozRequestFullscreen",
] as const;

const exitNames = [
  "exitFullscreen",
  "msExitFullscreen",
  "webkitExitFullscreen",
  "mozCancelFullScreen",
] as const;

export const fullscreenEvents = [
  "fullscreenchange",
  "webkitfullscreenchange",
  "mozfullscreenchange",
  "msfullscreenchange",
] as const;

export function fullscreenElementOf(page: DocumentOrShadowRoot): unknown {
  return elementNames.map((name) => Reflect.get(page, name)).find(Boolean);
}

function callFirst(owner: object, names: readonly string[]): unknown {
  const method = names
    .map((name): unknown => Reflect.get(owner, name))
    .find((found) => typeof found === "function");
  return typeof method === "function" ? Reflect.apply(method, owner, []) : undefined;
}

export const toggleFullscreen: BrowserCallback<
  [page: Document, element: Element | undefined],
  Promise<void>
> = async (page, element) => {
  await (element && !fullscreenElementOf(page)
    ? callFirst(element, enterNames)
    : callFirst(page, exitNames));
};
