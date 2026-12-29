import type { JSX } from "@solidjs/web";

type View = { readonly view: () => JSX.Element };
type OnlyItsLook = {
  readonly checksOnly: "look";
  readonly drawn: string;
  readonly pressable: string;
};

type AButton = {
  readonly checksOnly?: "tap";
  readonly drawn?: string;
  readonly pressable?: string;
};

export type TouchCase = View & (OnlyItsLook | AButton);

export type TouchCases = Readonly<Record<string, TouchCase>>;
