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
  "ColorSchemeScript 2": "data-osechi-script on the script",
  "ColorSchemeScript 4": 'osechiHtmlProps, which gives <html> data-osechi-color-scheme="light"',
  "Group 1":
    "--group-align, --group-justify and --group-wrap on the root, under the reference's names",
  "Modal 8": "zIndex and the Modal's variables",
  "Modal 9": "centered, fullScreen, yOffset and xOffset",
  "Modal 11": "transitionProps, onEnterTransitionEnd and onExitTransitionEnd",
  "Stack 1":
    "--stack-gap, --stack-align and --stack-justify on the root, under the reference's names",
  "step 13": "Modal",
  "step 14": "the rest of OsechiProvider",
} as const satisfies Record<GapKey, string>;

export type GapItem = keyof typeof parityGapItems;

type BehaviourGap = {
  readonly says: string;
  readonly specifiedBy:
    | "a TLA+ model, not yet written"
    | "verify-formal-accordion"
    | "verify-formal-button-states"
    | "verify-formal-tabs";
};

export const behaviourGapItems = {
  "Accordion 1": {
    says: "a press opens one item at most unless multiple, and with disableCollapse the open item stays open",
    specifiedBy: "verify-formal-accordion",
  },
  "Accordion 3": {
    says: "ArrowDown, ArrowUp, Home and End move focus among the enabled controls, wrapping only with loop",
    specifiedBy: "verify-formal-accordion",
  },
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
  "DirectionProvider 1": {
    says: "initialDirection is the direction createDirection gives until the provider reads ltr or rtl in the dir of <html>",
    specifiedBy: "a TLA+ model, not yet written",
  },
  "DirectionProvider 2": {
    says: "with detectDirection the provider takes the dir of <html> after hydration and follows each later change of it, and with detectDirection={false} it keeps its own direction",
    specifiedBy: "a TLA+ model, not yet written",
  },
  "Modal 2": {
    says: "closeOnEscape and closeOnClickOutside: closeOnEscape={false} keeps the Modal open on Escape",
    specifiedBy: "a TLA+ model, not yet written",
  },
} as const satisfies Record<GapKey, BehaviourGap>;
