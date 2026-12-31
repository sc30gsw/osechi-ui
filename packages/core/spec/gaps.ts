import { merged, tablesIn } from "#/spec/collected.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";

export type ComponentName = {
  [Name in keyof LibraryExports]: Name extends Capitalize<Name>
    ? LibraryExports[Name] extends (...args: never[]) => unknown
      ? Name
      : never
    : never;
}[keyof LibraryExports];

export const hookSections = [
  "createAccordion",
  "createAppShellResize",
  "createDelayedHover",
  "createEditable",
  "createHovered",
  "createMatches",
  "createPinInput",
  "createTimer",
  "createVirtualRows",
] as const satisfies readonly (keyof LibraryExports)[];

export type Section =
  | "foundations"
  | "ColorTheme"
  | "ThemeFunctions"
  | (typeof hookSections)[number]
  | ComponentName;

type GapKey = `${Section} ${number}` | `step ${number}`;

type BehaviourGap = {
  readonly says: string;
  readonly specifiedBy:
    | "a TLA+ model, not yet written"
    | "verify-formal-accordion"
    | "verify-formal-button-states"
    | "verify-formal-direction"
    | "verify-formal-held-text"
    | "verify-formal-modal"
    | "verify-formal-native-select"
    | "verify-formal-pin-input"
    | "verify-formal-tabs"
    | "verify-formal-transition";
};

export type Gaps = {
  readonly parity?: Readonly<Record<GapKey, string>>;
  readonly behaviour?: Readonly<Record<GapKey, BehaviourGap>>;
};

export interface ParityGapItems {}

export interface BehaviourGapItems {}

export type GapItem = keyof ParityGapItems;

const declared = tablesIn<Gaps>(
  "packages/core/spec/gaps",
  "Gaps",
  import.meta.glob<Readonly<Record<string, Gaps>>>("./gaps/*.ts", { eager: true }),
);

export const parityGapItems = merged(
  declared.map(([file, gaps]) => [file, gaps.parity] as const),
) as Readonly<ParityGapItems>;

export const behaviourGapItems = merged(
  declared.map(([file, gaps]) => [file, gaps.behaviour] as const),
) as Readonly<BehaviourGapItems>;
