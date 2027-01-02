import { type createAgent, elementOf } from "#/src/headless.ts";

type Agent = Pick<Awaited<ReturnType<typeof createAgent>>, "snapshot">;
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
  (component !== "pagination" &&
    element.contains(control) &&
    (!holdOthers.has(component) || control.matches(pressed)));

function described(control: Element): string {
  const tag = (control.cloneNode() as Element).outerHTML
    .replace(/<\/[^<]*$/, "")
    .replace(/ (?:class|style)="[^"]*"/g, "");
  const labels = (control as Partial<HTMLInputElement>).labels ?? [];
  const text = [...labels, control]
    .map(({ textContent }) => textContent.replace(/\s+/g, " ").trim())
    .find((each) => each !== "");
  return `${tag.slice(0, 120)}${text === undefined ? "" : ` "${text.slice(0, 60)}"`}`;
}

/**
 * Throws one error that lists every control on the page that a person can use
 * and `agent` cannot: links, buttons, fields, sliders and the like. Returns
 * nothing when there are none. A control inside `data-agent-hidden` is left out.
 *
 * Make the agent before the page renders, and let the page settle first. It
 * reads what the page lays out, so run it in a browser.
 *
 * @example
 * const agent = createAgent()
 * render(() => <AgentFields><SettingsPage /></AgentFields>, document.body)
 * await settle()
 * checkAgentReach(agent)
 */
export function checkAgentReach(agent: Agent, root: Element = document.body): void {
  const snapshot = agent.snapshot();
  const seen = snapshot
    .filter(({ component, offPage }) => !offPage && component !== "more" && component !== "closed")
    .map(({ ref, component }) => ({ component, element: elementOf(ref) }));
  const missed = Array.from(root.querySelectorAll(controlsOf))
    .filter(isForAPerson)
    .filter((control) => !seen.some((each) => reaches(each, control)));
  if (missed.length === 0) return;
  if (snapshot.some(({ component }) => component === "more")) {
    throw new Error(
      `checkAgentReach cannot judge this page: it holds more than the ${seen.length} components that an agent lists at once. Render a smaller part of it.`,
    );
  }
  throw new Error(
    [
      `Controls that an agent cannot use: ${missed.length}. Draw each with a component of @osechi/core inside AgentFields, or with a behaviour of @osechi/core/ui-sdk. Mark one that no agent should use with data-agent-hidden.`,
      ...missed.map((control) => `- ${described(control)}`),
    ].join("\n"),
  );
}
