import { isNull } from "#/formal/tabs/view-words.ts";

export const title =
  "The drive's click on a tab after a key, on a page that only its keys scroll and that has a scroll of its own still ending";

export const colors = {
  "Before the click": "tan",
  Clicking: "blue",
  "On its tab": "teal",
  Reported: "orange",
} as const;

type Drive = {
  phase: unknown;
  scroll: unknown;
  awaited: unknown;
  clickOn: unknown;
  reported: unknown;
};

export function group({ phase, clickOn, reported }: Drive): keyof typeof colors {
  if (phase === "done")
    return clickOn === "theTab" ? "On its tab" : reported === true ? "Reported" : "Clicking";
  return phase === "aimed" || phase === "down" ? "Clicking" : "Before the click";
}

const scrollWords: Record<string, string> = {
  still: "the page is still",
  asked: "the browser is about to scroll the page",
  moving: "the page is scrolling",
};

const phaseWords: Record<string, string> = {
  ready: "the drive is ready",
  updated: "the page has run a rendering update",
  keyDone: "the key is done",
  aimed: "the drive aims at the tab",
  down: "the mouse is down",
  done: "the click is over",
};

export function state({ phase, scroll, awaited }: Drive): string {
  const waits = isNull(awaited) ? "" : `, waiting for the scroll ${String(awaited)} to end`;
  return `${phaseWords[String(phase)] ?? String(phase)}${waits}; ${scrollWords[String(scroll)] ?? String(scroll)}`;
}

export function step(action: string, from: Drive, to: Drive): string {
  if (action.startsWith("pressKey")) {
    if (to.scroll === "asked" && from.scroll !== "asked")
      return "you press a key the page leaves to the browser, which scrolls";
    return "you press a key that scrolls nothing";
  }
  if (action === "renderingUpdate") return "the page runs a rendering update";
  if (action === "aim") return "the drive aims at the tab";
  if (action === "mouseDown") return "the mouse goes down";
  if (action === "mouseUp")
    return to.clickOn === "theTab"
      ? "the click lands on its tab"
      : "the click misses its tab and the drive says so";
  if (action === "pageScrolls") return "the page scrolls";
  if (action === "scrollEnds") return "the scroll ends";
  if (action === "anEarlierScrollEnds") return "an earlier scroll ends";
  if (action === "somethingElseMovesThePage") return "something else moves the page";
  return "nothing more happens";
}
