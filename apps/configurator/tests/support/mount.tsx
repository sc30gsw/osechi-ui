import { render } from "@solidjs/web";
import axe from "axe-core";
import { flush } from "solid-js";
import { page } from "vite-plus/test/browser";
import { resetLabel } from "#/src/code-view.tsx";
import { groupsAttribute, StandaloneConfigurator } from "#/src/Configurator.tsx";
import { inputOf } from "#/tests/support/inputs.ts";

export type Mounted = { readonly host: HTMLElement; readonly dispose: () => void };

export function mountConfigurator(
  name: string,
  scheme?: "light" | "dark",
  onChange?: (name: string, value: unknown) => void,
  given: Readonly<Record<string, unknown>> = {},
): Mounted {
  const input = inputOf(name);
  const host = document.createElement("div");
  if (scheme !== undefined) host.setAttribute("data-osechi-color-scheme", scheme);
  host.style.background = "var(--osechi-color-body)";
  document.body.append(host);
  const dispose = render(
    () => (
      <StandaloneConfigurator
        input={{ ...input, initial: { ...input.initial, ...given } }}
        schemeSwitch
        onChange={onChange}
      />
    ),
    host,
  );
  flush();
  return {
    host,
    dispose: () => {
      dispose();
      host.remove();
    },
  };
}

export function openEveryGroup(host: HTMLElement): void {
  for (const control of host.querySelectorAll<HTMLButtonElement>(
    `[${groupsAttribute}] [data-accordion-control][aria-expanded="false"]`,
  )) {
    control.click();
  }
  flush();
}

type Control = { readonly role: string; readonly name: string; readonly element: Element };

function roleOf(element: Element): string {
  if (element instanceof HTMLFieldSetElement) return "group";
  if (element instanceof HTMLSelectElement) return "combobox";
  if (element instanceof HTMLTextAreaElement) return "textbox";
  if (element instanceof HTMLButtonElement) return "button";
  if (!(element instanceof HTMLInputElement)) return element.tagName.toLowerCase();
  const declared = element.getAttribute("role");
  if (declared !== null) return declared;
  const byType: Readonly<Record<string, string>> = {
    checkbox: "checkbox",
    radio: "radio",
    range: "slider",
    number: "spinbutton",
  };
  return byType[element.type] ?? "textbox";
}

export function controlsOf(host: HTMLElement): Control[] {
  axe.setup(document);
  try {
    return [...host.querySelectorAll("input, select, textarea, fieldset, button")]
      .filter(
        (element) => element.closest(`[${groupsAttribute}] [data-accordion-control]`) === null,
      )
      .map((element) => ({
        role: roleOf(element),
        name: axe.commons.text.accessibleText(element),
        element,
      }));
  } finally {
    axe.teardown();
  }
}

export const controlRoles = new Set([
  "switch",
  "group",
  "slider",
  "combobox",
  "textbox",
  "spinbutton",
]);

export async function overflowingRegionsBecomeTabStops(): Promise<void> {
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  await frame();
  await frame();
}

export function preview(host: HTMLElement): Element {
  const found = page.elementLocator(host).getByRole("group", { name: "Preview", exact: true });
  return found.element();
}

export const statusOf = (host: HTMLElement) =>
  host.querySelector('section[aria-label="Code"]')?.textContent ?? "";

export const resetOf = (host: HTMLElement) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent === resetLabel);

export async function groupsAreOpen(host: HTMLElement): Promise<void> {
  await overflowingRegionsBecomeTabStops();
  for (
    let moving = host.querySelectorAll("[data-moving]");
    moving.length > 0;
    moving = host.querySelectorAll("[data-moving]")
  ) {
    for (const panel of moving) for (const animation of panel.getAnimations()) animation.finish();
    await overflowingRegionsBecomeTabStops();
  }
}
