import type { JSX } from "@solidjs/web";
import type * as Library from "#/src/index.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

export const library = (await import("#/dist/index.js")) as typeof Library;

export const theToken = "the --osechi-font-family token";
export const theApps = "the app's font";

export type Read = [
  part: string,
  font: typeof theToken | typeof theApps,
  of: (host: Element) => Element | null,
];

export const rootFont = "Georgia, serif";

export const throughTheRoot = {
  ff: "Courier New, monospace",
  styles: { root: { "--osechi-font-family": rootFont } },
};

export type FontFamilySection = {
  markup: () => JSX.Element;
  reads: Readonly<Partial<Record<ComponentName, Read[]>>>;
  throughTheRoot?: {
    name: string;
    markup: (props: typeof throughTheRoot) => JSX.Element;
    parts: [part: string, selector: string][];
  }[];
};

export interface FontFamilyReads {}

export const byTestId = (id: string) => (host: Element) =>
  host.querySelector(`[data-testid="${id}"]`);

export const inside = (id: string, selector: string) => (host: Element) =>
  byTestId(id)(host)?.querySelector(selector) ?? null;
