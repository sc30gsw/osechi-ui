import { type createAgent, elementOf } from "#/src/headless.ts";

type Agent = Pick<Awaited<ReturnType<typeof createAgent>>, "snapshot">;
type Seen = ReturnType<Agent["snapshot"]>[number];

const pressable = ["button", '[role="button"]', '[role^="menuitem"]'].join(", ");

const links = 'a[href], [role="link"]';

const controlsOf = [
  pressable,
  links,
  '[contenteditable]:not([contenteditable="false"])',
  'input:not([type="hidden"])',
  "select",
  '[role="separator"][tabindex]',
  "summary",
  "textarea",
  ...[
    "checkbox",
    "combobox",
    "radio",
    "searchbox",
    "slider",
    "spinbutton",
    "switch",
    "tab",
    "textbox",
  ].map((role) => `[role="${role}"]`),
].join(", ");

const radios = 'input[type="radio"], [role="radio"]';

const ownControls = new Map([
  ["pin-input", "input"],
  ["radio-group", radios],
  ["rating", radios],
  ["time-grid", "button"],
  ["time-picker", "input"],
]);

const isShown = (control: Element) =>
  control.checkVisibility({ visibilityProperty: true }) &&
  control.closest('[aria-hidden="true"], [data-agent-hidden], [inert]') === null;

const opensOnly = new Set(["setOpen", "press"]);

const textOf = ({ textContent }: Element) => textContent.replace(/\s+/g, " ").trim();

function nameOf(control: Element): string {
  const labels = (control as Partial<HTMLInputElement>).labels ?? [];
  const texts = [control.getAttribute("aria-label") ?? "", ...[...labels, control].map(textOf)];
  return texts.find((each) => each !== "") ?? "";
}

const takesAValue = ({ disabled, actions }: Seen) =>
  disabled === true || actions.some((action) => !opensOnly.has(action));

const isOperable = (seen: Seen, control: Element) =>
  control.matches(pressable) || control.matches(links) || takesAValue(seen);

const isLinkPart = ({ component }: Seen, control: Element) =>
  control.matches(links) && control.getAttribute("data-slot") === `${component}-link`;

function canUse(seen: Seen, control: Element): boolean {
  const { component, label, actions } = seen;
  const element = elementOf(seen.ref);
  if (element === control) return isOperable(seen, control);
  const slot = control.getAttribute("data-slot") ?? "";
  const isInside = element.contains(control);
  if (slot.startsWith(`${component}-`) || (slot === component && isInside)) {
    return isOperable(seen, control) && !isLinkPart(seen, control);
  }
  if (control.matches(pressable) && actions.includes("press")) {
    return isInside || control.closest(`[data-slot^="${component}-"]`) !== null;
  }
  if (!isInside) return false;
  const own = ownControls.get(component);
  if (own !== undefined && control.matches(own)) return true;
  return slot !== "" && takesAValue(seen) && label === nameOf(control);
}

function described(control: Element): string {
  const attributes = ["type", "role", "name", "href"].flatMap((name) => {
    const value = control.getAttribute(name);
    return value === null ? [] : [` ${name}="${value.slice(0, 60)}"`];
  });
  const name = nameOf(control);
  return `<${control.localName}${attributes.join("")}>${name === "" ? "" : ` "${name.slice(0, 60)}"`}`;
}

/**
 * Throws one error that lists every link, button and field on the page that
 * `agent` cannot use, or returns nothing when there are none. It leaves out
 * what nobody sees, and what is inside `data-agent-hidden`. When the page holds
 * more than an agent lists at once, the error asks for a smaller part.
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
  const seen = snapshot.filter(
    ({ component, offPage }) => !offPage && component !== "more" && component !== "closed",
  );
  const missed = Array.from(root.querySelectorAll(controlsOf))
    .filter(isShown)
    .filter((control) => !seen.some((each) => canUse(each, control)));
  if (missed.length === 0) return;
  if (snapshot.some(({ component }) => component === "more")) {
    throw new Error(
      `checkAgentReach cannot judge this page: it holds more than the ${seen.length} components that an agent lists at once. Render a smaller part of it.`,
    );
  }
  throw new Error(
    [
      `Controls that an agent cannot use: ${missed.length}. Draw each inside AgentFields with a component that an agent can use, which the README of @osechi/core lists, or with a behaviour of @osechi/core/ui-sdk. Mark one that no agent should use with data-agent-hidden.`,
      ...missed.map((control) => `- ${described(control)}`),
    ].join("\n"),
  );
}
