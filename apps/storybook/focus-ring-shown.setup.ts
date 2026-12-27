import { userEvent } from "vite-plus/test/browser";

function focusStop(): HTMLButtonElement {
  const stop = document.createElement("button");
  document.body.append(stop);
  return stop;
}

function showsARing(stop: HTMLElement): boolean {
  stop.focus();
  return stop.matches(":focus-visible");
}

const [first, second] = [focusStop(), focusStop()];
try {
  if (!showsARing(first)) {
    await userEvent.tab();
    second.blur();
    if (!showsARing(first)) {
      throw new Error(
        "A focus that a script gives shows no ring in this page, and a pressed Tab did not bring it back, so a story of this file would fail for what an earlier file left. Find what else the browser keeps from an earlier focus.",
      );
    }
  }
} finally {
  first.remove();
  second.remove();
}
