import type { JSX } from "@solidjs/web";
import type { Scale } from "#/src/style-prop-table.ts";

type ChildRule = {
  readonly when?: string;
  readonly path: readonly [string, ...string[]];
  readonly set: (own: string) => Readonly<Record<string, string>>;
};

const joinedParts = `:is(${["Button", "ButtonGroupSection", "IconButton", "IconButtonGroupSection"]
  .map((part) => `[class~="osechi-${part}-root"]`)
  .join(", ")})`;
const separator = {
  content: '""',
  position: "absolute",
  "background-color": "currentColor",
  opacity: "0.15",
};

const joinedRaised = `${joinedParts}[data-variant="default"]:not(:only-child)`;

export const joinedNeighbours: readonly ChildRule[] = [
  {
    path: [joinedParts],
    set: () => ({ position: "relative", transform: "none" }),
  },
  {
    path: [joinedRaised],
    set: () => ({ "box-shadow": "none" }),
  },
  {
    path: [`${joinedRaised}::after`],
    set: (own) => ({
      content: '""',
      position: "absolute",
      inset: `calc(${own} * -1)`,
      "border-radius": "inherit",
      "box-shadow": "var(--joined-shadow)",
      "clip-path": "var(--joined-shadow-between)",
      "pointer-events": "none",
    }),
  },
  {
    path: [`${joinedRaised}:first-child::after`],
    set: () => ({ "clip-path": "var(--joined-shadow-first)" }),
  },
  {
    path: [`${joinedRaised}:last-child::after`],
    set: () => ({ "clip-path": "var(--joined-shadow-last)" }),
  },
  {
    when: '[data-orientation="horizontal"]',
    path: [`${joinedRaised}:not(:first-child)::after`],
    set: (own) => ({ "inset-inline-start": `calc(${own} * -1 - var(--joined-shadow-reach))` }),
  },
  {
    when: '[data-orientation="horizontal"]',
    path: [`${joinedRaised}:not(:last-child)::after`],
    set: () => ({ "inset-inline-end": "calc(var(--joined-shadow-reach) * -1)" }),
  },
  {
    when: '[data-orientation="vertical"]',
    path: [`${joinedRaised}:not(:first-child)::after`],
    set: (own) => ({ "inset-block-start": `calc(${own} * -1 - var(--joined-shadow-reach))` }),
  },
  {
    when: '[data-orientation="vertical"]',
    path: [`${joinedRaised}:not(:last-child)::after`],
    set: () => ({ "inset-block-end": "calc(var(--joined-shadow-reach) * -1)" }),
  },
  {
    when: '[data-orientation="horizontal"]',
    path: ["*:not(:last-child)"],
    set: (own) => ({
      "border-end-end-radius": "0px",
      "border-start-end-radius": "0px",
      "border-inline-end-width": own,
    }),
  },
  {
    when: '[data-orientation="horizontal"]',
    path: ["*:not(:first-child)"],
    set: (own) => ({
      "border-start-start-radius": "0px",
      "border-end-start-radius": "0px",
      "border-inline-start-width": own,
      "margin-inline-start": `calc(${own} * -1)`,
    }),
  },
  {
    when: '[data-orientation="horizontal"]',
    path: [`${joinedParts}:not(:first-child)::before`],
    set: (own) => ({
      ...separator,
      "inset-block": "25%",
      "inset-inline-start": `calc(${own} * -1)`,
      "inline-size": own,
    }),
  },
  {
    when: '[data-orientation="vertical"]',
    path: ["*:not(:last-child)"],
    set: (own) => ({
      "border-end-start-radius": "0px",
      "border-end-end-radius": "0px",
      "border-block-end-width": own,
    }),
  },
  {
    when: '[data-orientation="vertical"]',
    path: ["*:not(:first-child)"],
    set: (own) => ({
      "border-start-start-radius": "0px",
      "border-start-end-radius": "0px",
      "border-block-start-width": own,
      "margin-block-start": `calc(${own} * -1)`,
    }),
  },
  {
    when: '[data-orientation="vertical"]',
    path: [`${joinedParts}:not(:first-child)::before`],
    set: (own) => ({
      ...separator,
      "inset-inline": "25%",
      "inset-block-start": `calc(${own} * -1)`,
      "block-size": own,
    }),
  },
  {
    path: ["*:focus-visible"],
    set: () => ({ "z-index": "1" }),
  },
];

type RowValue = {
  readonly kind: "length" | "raw";
  readonly scale?: Scale;
  readonly responsive: boolean;
};

type RootProperty = Exclude<keyof JSX.CSSProperties, `-${string}`>;

export type VariableRow =
  | (RowValue & {
      readonly property: RootProperty;
      readonly within?: string;
      readonly children?: never;
    })
  | (RowValue & {
      readonly property?: never;
      readonly within?: never;
      readonly children?: readonly ChildRule[];
    });

type VariableRows = Readonly<Record<string, VariableRow>>;

export type Variables<Rows extends VariableRows = VariableRows> = {
  readonly component: string;
  readonly rows: Rows;
};

export function defineVariables<
  const Rows extends VariableRows,
  const Component extends string = string,
>(
  component: Component,
  rows: Rows & { readonly [Name in keyof Rows]: { readonly within?: keyof Rows } },
): Variables<Rows> & { readonly component: Component } {
  return { component, rows };
}

export function isVariables(value: unknown): value is Variables {
  return (
    typeof value === "object" &&
    value !== null &&
    "component" in value &&
    typeof value.component === "string" &&
    "rows" in value &&
    typeof value.rows === "object" &&
    value.rows !== null
  );
}
