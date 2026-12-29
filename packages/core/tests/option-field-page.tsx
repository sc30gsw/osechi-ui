import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { onTestFinished } from "vite-plus/test";
import { atRest } from "#/tests/moments.ts";

export function found<Sought>(sought: Sought | null | undefined): Sought {
  if (sought === null || sought === undefined) throw new Error("The page does not have it.");
  return sought;
}

export function optionFieldPage(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const field = () => found(host.querySelector<HTMLInputElement>('[role="combobox"]'));
  const list = () => document.querySelector<HTMLElement>('[role="listbox"]');
  const options = () => [...(list()?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
  return {
    host,
    field,
    list,
    options,
    message: () => document.querySelector(".osechi-Select-empty")?.textContent,
    isOpen: () => field().getAttribute("aria-expanded") === "true",
    labels: () => options().map((option) => option.textContent),
    selected: () => list()?.querySelector("[data-combobox-selected]")?.textContent,
    hidden: () => found(host.querySelector<HTMLInputElement>('input[type="hidden"]')),
    option: (name: string) => found(options().find((option) => option.textContent === name)),
  };
}

export async function write(field: HTMLInputElement, text: string): Promise<void> {
  field.value = text;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  await atRest();
}
