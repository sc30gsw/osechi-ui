import type { JSX } from "@solidjs/web";

export type TouchCase = {
  readonly view: () => JSX.Element;
  readonly drawn?: string;
  readonly pressable?: string;
  readonly checksOnly?: "look" | "tap";
};

export type TouchCases = Readonly<Record<string, TouchCase>>;
