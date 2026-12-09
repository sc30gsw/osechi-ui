import { looks, tabs, testColours } from "#/spec/fixtures.ts";
import type { LookEntry, LookFixture, LookProperty, LookSpec, Scheme } from "#/spec/format.ts";
import { schemes, statuses, tabsReference, visualReference } from "#/spec/look/reference.ts";

const firstTab = { of: "TabsTab", part: "root" } as const;
const list = { of: "TabsList", part: "root" } as const;
const atList = { at: list } as const;

type Spot = { readonly at?: typeof firstTab | typeof list; readonly state?: "hover" };

function entry(
  fixture: LookFixture,
  property: LookProperty,
  value: string,
  spot: Spot = { at: firstTab },
  scheme: Scheme = "light",
): LookEntry {
  return looks(fixture, property, value, "step 8", { at: firstTab, ...spot, scheme });
}

function holding(
  fixture: LookFixture,
  property: LookProperty,
  value: string,
  spot: Spot = { at: firstTab },
  scheme: Scheme = "light",
): LookEntry {
  return looks(fixture, property, value, undefined, { at: firstTab, ...spot, scheme });
}

const selected = tabs();
const resting = tabs({ root: { defaultValue: "b" } });
const vertical = tabs({ root: { orientation: "vertical" } });
const right = tabs({ root: { orientation: "vertical" }, unbuiltRoot: { placement: "right" } });
const inverted = tabs({ unbuiltRoot: { inverted: true } });
const pills = tabs({ unbuiltRoot: { variant: "pills" } });
const restingPill = tabs({ root: { defaultValue: "b" }, unbuiltRoot: { variant: "pills" } });
const colouredPill = tabs({ unbuiltRoot: { variant: "pills", color: testColours.salmon } });
const whiteTextPill = tabs({
  unbuiltRoot: { variant: "pills", color: testColours.salmon, autoContrast: false },
});
const outline = tabs({ unbuiltRoot: { variant: "outline" } });
const restingOutline = tabs({ root: { defaultValue: "b" }, unbuiltRoot: { variant: "outline" } });
const grown = tabs({ list: { grow: true } });
const centred = tabs({ list: { justify: "center" } });

function coloursIn(scheme: Scheme): LookEntry[] {
  const tokens = visualReference[scheme];
  return [
    holding(selected, "border-bottom-color", tokens.border, atList, scheme),
    entry(resting, "color", tokens.muted, undefined, scheme),
    entry(selected, "color", tokens.foreground, undefined, scheme),
    holding(selected, "border-bottom-color", tokens.accent, undefined, scheme),
    entry(selected, "background-color", "transparent", undefined, scheme),
    entry(vertical, "border-left-color", tokens.accent, undefined, scheme),
    entry(pills, "background-color", tokens.neutral, atList, scheme),
    entry(pills, "background-color", tokens.segment, undefined, scheme),
    entry(pills, "color", tokens.segmentForeground, undefined, scheme),
    entry(restingPill, "color", tokens.muted, undefined, scheme),
    entry(colouredPill, "background-color", testColours.salmon, undefined, scheme),
    entry(colouredPill, "color", "black", undefined, scheme),
    entry(whiteTextPill, "color", "white", undefined, scheme),
    entry(outline, "background-color", tokens.surface, undefined, scheme),
    entry(outline, "border-top-color", tokens.border, undefined, scheme),
    entry(outline, "border-bottom-color", "transparent", undefined, scheme),
    entry(restingOutline, "color", tokens.muted, undefined, scheme),
  ];
}

const { line, border } = tabsReference;

export const tabsLook: LookSpec = [
  ...schemes.flatMap(coloursIn),
  holding(selected, "border-bottom-width", border, atList),
  holding(selected, "border-bottom-width", line),
  entry(selected, "height", tabsReference.height),
  holding(selected, "padding-inline-start", tabsReference.paddingInline),
  entry(selected, "font-size", tabsReference.fontSize),
  entry(selected, "font-weight", tabsReference.fontWeight),
  entry(resting, "opacity", statuses.hoveredOpacity, { at: firstTab, state: "hover" }),
  holding(selected, "opacity", "1", { at: firstTab, state: "hover" }),
  entry(selected, "transition-property", tabsReference.transition.property),
  entry(selected, "transition-duration", tabsReference.transition.duration),
  entry(vertical, "border-left-width", border, atList),
  entry(vertical, "border-right-width", "0px", atList),
  entry(vertical, "border-left-width", line),
  holding(right, "border-right-width", border, atList),
  holding(right, "border-left-width", "0px", atList),
  holding(right, "border-right-width", line),
  entry(inverted, "border-top-width", border, atList),
  entry(inverted, "border-bottom-width", "0px", atList),
  entry(inverted, "border-top-width", line),
  entry(pills, "padding-inline-start", tabsReference.pillsPadding, atList),
  entry(pills, "border-top-left-radius", tabsReference.pillRadius),
  entry(outline, "border-top-width", border),
  entry(outline, "border-top-left-radius", tabsReference.radius),
  holding(outline, "border-bottom-width", border, atList),
  entry(grown, "flex-grow", "1"),
  entry(centred, "justify-content", "center", atList),
];
