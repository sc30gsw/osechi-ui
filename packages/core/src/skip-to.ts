import { shown, warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";
import { holdsAModifier } from "#/src/modifier-keys.ts";

function takesFocus(element: HTMLElement): boolean {
  const before = document.activeElement;
  element.focus({ preventScroll: true });
  const now = document.activeElement;
  return now === element || (now !== before && element.contains(now));
}

function takesFocusForNow(element: HTMLElement): boolean {
  const tabindex = element.getAttribute("tabindex");
  const outline = element.style.getPropertyValue("outline") === "" ? "outline-style" : "outline";
  const style = element.style.getPropertyValue(outline);
  const priority = element.style.getPropertyPriority(outline);
  const giveBack = () => {
    if (document.activeElement === element) return;
    element.removeEventListener("blur", giveBack);
    if (tabindex === null) element.removeAttribute("tabindex");
    else element.setAttribute("tabindex", tabindex);
    element.style.setProperty(outline, style, priority);
    if (element.getAttribute("style") === "") element.removeAttribute("style");
  };
  element.tabIndex = -1;
  element.style.setProperty(outline, "none", "important");
  element.addEventListener("blur", giveBack);
  if (takesFocus(element)) return true;
  giveBack();
  return false;
}

export function skipTo(id: string, event: MouseEvent): void {
  if (holdsAModifier(event)) return;
  const element = document.getElementById(id);
  if (element === null || !(takesFocus(element) || takesFocusForNow(element))) {
    const found = element === null ? "no element" : "only an element that cannot take the focus";
    warnInTheBrowserDuringDevelopment(
      () =>
        `SkipLink found ${found} with the id ${shown(id)}, so it leaves the press to the browser. Give target the id of an element that the page shows.`,
    );
    return;
  }
  event.preventDefault();
  element.scrollIntoView();
}
