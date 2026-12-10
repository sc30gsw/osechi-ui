type Kind = "button" | "a" | "div" | "custom";
type RenderedKind = "a" | "button";

export type UnstyledButtonSetup = {
  readonly component: Kind;
  readonly renderRoot: RenderedKind | undefined;
  readonly attributes: Readonly<Record<string, string | number | boolean>>;
};

export const unstyledButtonCasesId = "unstyled-button-cases";

const kinds: readonly Kind[] = ["button", "a", "div", "custom"];
const renderedKinds: readonly (RenderedKind | undefined)[] = [undefined, "a", "button"];

const attributeSets: readonly Readonly<Record<string, string | number | boolean>>[] = [
  {},
  { type: "submit" },
  { disabled: true },
  {
    href: "#unstyled-button",
    "data-slot": "consumer-slot",
    "data-disabled": "",
    role: "switch",
    tabIndex: -1,
    "aria-disabled": "true",
    "aria-label": "Consumer label",
  },
];

export const unstyledButtonSetups: readonly UnstyledButtonSetup[] = kinds.flatMap((component) =>
  renderedKinds.flatMap((renderRoot) =>
    attributeSets.map((attributes, index) => ({
      component,
      renderRoot,
      attributes: {
        ...attributes,
        "data-case": `${component}-${renderRoot ?? "none"}-${index}`,
      },
    })),
  ),
);
