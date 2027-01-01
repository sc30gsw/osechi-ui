import { Text } from "@osechi/core";
import { For } from "solid-js";

export const beside = 300;

export const ownPage = { docs: { story: { inline: false, height: "420px" } } } as const;

const lines = Array.from({ length: 60 }, (_, index) => `Order ${index + 1}`);

export function Orders() {
  return <For each={lines}>{(line) => <Text>{line}</Text>}</For>;
}

export const sectionOf = (canvasElement: HTMLElement, name: string) => {
  const found = canvasElement.querySelector<HTMLElement>(`.osechi-AppShell-${name}`);
  if (found === null) throw new Error(`no ${name}`);
  return found;
};

export const styleOf = (canvasElement: HTMLElement, name: string) =>
  getComputedStyle(sectionOf(canvasElement, name));

export const boxOf = (canvasElement: HTMLElement, name: string) => {
  const { x, y, width, height } = sectionOf(canvasElement, name).getBoundingClientRect();
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
};
