import type { createAgent } from "#/src/headless.ts";

type Agent = Awaited<ReturnType<typeof createAgent>>;
type Seen = { readonly component: string; readonly element: Element };

const controlsOf = [
  "a[href]",
  '[role="separator"][tabindex]',
  "button",
  'input:not([type="hidden"])',
  "select",
  "textarea",
  ...["button", "checkbox", "combobox", "link", "radio", "slider", "spinbutton", "switch"].map(
    (role) => `[role="${role}"]`,
  ),
].join(", ");

const pressed = 'a[href], button, [role="button"], [role^="menuitem"]';

const holdOthers = new Set(["accordion", "carousel", "collapsible", "dialog", "popover", "tabs"]);

const isForAPerson = (control: Element) =>
  control.checkVisibility({ visibilityProperty: true }) &&
  control.closest('[aria-hidden="true"], [data-agent-hidden], [inert]') === null;

const reaches = ({ component, element }: Seen, control: Element) =>
  element === control ||
  (element.contains(control) && (!holdOthers.has(component) || control.matches(pressed)));

/** The controls in `root` that `agent` cannot see. `elementOf` is the SDK's own. */
export function controlsOutOfReach(
  agent: Agent,
  elementOf: (ref: string) => Element,
  root: Element,
): string[] {
  const seen = agent
    .snapshot()
    .filter(({ component, offPage }) => !offPage && component !== "more" && component !== "closed")
    .map(({ ref, component }) => ({ component, element: elementOf(ref) }));
  return Array.from(root.querySelectorAll(controlsOf))
    .filter(isForAPerson)
    .filter((control) => !seen.some((each) => reaches(each, control)))
    .map((control) => control.cloneNode() as Element)
    .map(({ outerHTML }) => outerHTML.replace(/ class="[^"]*"/, "").slice(0, 120));
}
