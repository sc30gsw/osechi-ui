import type * as Library from "#/src/index.ts";

type LibraryExports = typeof Library;

export type ComponentName = {
  [Name in keyof LibraryExports]: Name extends Capitalize<Name>
    ? LibraryExports[Name] extends (...args: never[]) => unknown
      ? Name
      : never
    : never;
}[keyof LibraryExports];

export type Section = "foundations" | ComponentName;

type GapKey = `${Section} ${number}` | `step ${number}`;

export const parityGapItems = {
  "foundations 19": "the static Component.classes, each part's stable class",
  "foundations 20": "the static Component.varsResolver",
  "Button 3":
    "the white and gradient variants and the colour variables under the reference's names",
  "Button 22": "the look of each variant in each state and scheme",
  "Tabs 9": "keepMountedMode",
  "Tabs 11": "the tabSection part with data-position",
  "ColorSchemeScript 2": "data-osechi-script on the script",
  "ColorSchemeScript 4": 'osechiHtmlProps, which gives <html> data-color-scheme="light"',
  "Group 1":
    "--group-align, --group-justify and --group-wrap on the root, under the reference's names",
  "Modal 8": "zIndex and the Modal's variables",
  "TextInput 2": "description and error, shown together",
  "Stack 1":
    "--stack-gap, --stack-align and --stack-justify on the root, under the reference's names",
  "OsechiProvider 8":
    "the colour-scheme manager in the reference's shape, on data-osechi-color-scheme",
  "step 8": "Tabs",
  "step 10": "TextInput",
  "step 12": "Accordion and Collapse, which replace Disclosure",
  "step 13": "Modal",
  "step 14": "the rest of OsechiProvider",
} as const satisfies Record<GapKey, string>;

export type GapItem = keyof typeof parityGapItems;

type BehaviourGap = {
  readonly says: string;
  readonly specifiedBy:
    | "a tla-ts model, not yet written"
    | "verify-formal-button-states"
    | "verify-formal-tabs";
};

export const behaviourGapItems = {
  "Button 24": {
    says: "a disabled Button does not call onClick",
    specifiedBy: "verify-formal-button-states",
  },
  "Button 25": {
    says: "a Button given data-disabled keeps taking focus",
    specifiedBy: "verify-formal-button-states",
  },
  "Button 26": {
    says: "a loading Button keeps focus and does not call onClick",
    specifiedBy: "verify-formal-button-states",
  },
  "Button 27": {
    says: "a consumer's onFocus and onBlur are called once per focus and blur",
    specifiedBy: "verify-formal-button-states",
  },
  "Modal 2": {
    says: "closeOnEscape and closeOnClickOutside: closeOnEscape={false} keeps the Modal open on Escape",
    specifiedBy: "a tla-ts model, not yet written",
  },
  "Tabs 12": {
    says: "Tab from the selected tab moves focus to its panel",
    specifiedBy: "a tla-ts model, not yet written",
  },
  "Tabs 13": {
    says: "with defaultValue=null and the first tab disabled, the first enabled tab is the list's one tab stop",
    specifiedBy: "verify-formal-tabs",
  },
} as const satisfies Record<GapKey, BehaviourGap>;
