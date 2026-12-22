import { looks, tabs, testColours } from "#/spec/fixtures.ts";
import type { LookEntry, LookFixture, LookProperty, LookSpec, Scheme } from "#/spec/format.ts";
import { schemes, statuses, tabsReference, visualReference } from "#/spec/look/reference.ts";

const firstTab = { of: "TabsTab", part: "root" } as const;
const list = { of: "TabsList", part: "root" } as const;
const indicator = { of: "TabsIndicator", part: "root" } as const;
const atList = { at: list } as const;
const atIndicator = { at: indicator } as const;

type Spot = {
  readonly at?: typeof firstTab | typeof list | typeof indicator;
  readonly state?: "hover";
};

function entry(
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
const disabled = tabs({ root: { defaultValue: "b" }, firstTab: { disabled: true } });
const selectedDisabled = tabs({ firstTab: { disabled: true } });
const vertical = tabs({ root: { orientation: "vertical" } });
const right = tabs({ root: { orientation: "vertical", placement: "right" } });
const inverted = tabs({ root: { inverted: true } });
const pills = tabs({ root: { variant: "pills" } });
const unstyledRoot = { variant: "pills", unstyled: true } as const;
const unstyledPills = tabs({ root: unstyledRoot, indicator: true });
const unstyledRoundedPills = tabs({ root: { ...unstyledRoot, radius: 8 }, indicator: true });
const roundedPills = tabs({ root: { variant: "pills", radius: 8 }, indicator: true });
const memberRadius = tabs({
  root: { variant: "pills" },
  firstTab: { style: { "--tabs-radius": "0.125rem" } },
});
const unstyledParts = tabs({
  root: { variant: "pills" },
  list: { unstyled: true },
  firstTab: { unstyled: true },
});
const unstyledRoundedParts = tabs({
  root: { variant: "pills", radius: 8 },
  list: { unstyled: true },
  firstTab: { unstyled: true },
});
const colouredPill = tabs({ root: { variant: "pills", color: testColours.salmon } });
const whiteTextPill = tabs({
  root: { variant: "pills", color: testColours.salmon, autoContrast: false },
});
const tabColouredPill = tabs({
  root: { variant: "pills", color: "navy" },
  firstTab: { color: testColours.salmon },
});
const whiteTextTabPill = tabs({
  root: { variant: "pills", color: "navy", autoContrast: false },
  firstTab: { color: testColours.salmon },
});
const indicated = tabs({ indicator: true });
const indicatedPills = tabs({ root: { variant: "pills" }, indicator: true });
const indicatedTabColouredPill = tabs({
  root: { variant: "pills", color: "navy" },
  firstTab: { color: testColours.salmon },
  indicator: true,
});
const outline = tabs({ root: { variant: "outline" } });
const verticalOutline = tabs({ root: { variant: "outline", orientation: "vertical" } });
const rightOutline = tabs({
  root: { variant: "outline", orientation: "vertical", placement: "right" },
});
const indicatedInverted = tabs({ root: { inverted: true }, indicator: true });
const indicatedVertical = tabs({ root: { orientation: "vertical" }, indicator: true });
const indicatedRight = tabs({
  root: { orientation: "vertical", placement: "right" },
  indicator: true,
});
const grown = tabs({ list: { grow: true } });
const verticalGrown = tabs({ root: { orientation: "vertical" }, list: { grow: true } });
const centred = tabs({ list: { justify: "center" } });
const defaultTabInPills = tabs({ root: { variant: "pills" }, firstTab: { variant: "default" } });
const outlineTabInPills = tabs({ root: { variant: "pills" }, firstTab: { variant: "outline" } });
const outlineTabInVertical = tabs({
  root: { orientation: "vertical" },
  firstTab: { variant: "outline" },
});
const defaultListInPills = tabs({ root: { variant: "pills" }, list: { variant: "default" } });
const pillsListInDefault = tabs({ list: { variant: "pills" } });
const pillBesideLine = tabs({ firstTab: { variant: "pills" }, indicator: true });
const colouredPillBesideLine = tabs({
  root: { color: testColours.salmon },
  firstTab: { variant: "pills" },
  indicator: true,
});
const tabColouredPillBesideLine = tabs({
  root: { color: "navy" },
  firstTab: { variant: "pills", color: testColours.salmon },
  indicator: true,
});
const lineBesidePill = tabs({
  root: { variant: "pills", color: testColours.salmon },
  firstTab: { variant: "default" },
  indicator: true,
});

function coloursIn(scheme: Scheme): LookEntry[] {
  const tokens = visualReference[scheme];
  return [
    entry(selected, "border-bottom-color", tokens.border, atList, scheme),
    entry(selected, "color", tokens.foreground, undefined, scheme),
    entry(selected, "border-bottom-color", tokens.accent, undefined, scheme),
    entry(selected, "background-color", "transparent", undefined, scheme),
    entry(vertical, "border-left-color", tokens.accent, undefined, scheme),
    entry(pills, "background-color", tokens.neutral, atList, scheme),
    entry(pills, "background-color", tokens.segment, undefined, scheme),
    entry(pills, "color", tokens.segmentForeground, undefined, scheme),
    entry(colouredPill, "background-color", testColours.salmon, undefined, scheme),
    entry(colouredPill, "color", "black", undefined, scheme),
    entry(whiteTextPill, "color", "white", undefined, scheme),
    entry(tabColouredPill, "background-color", testColours.salmon, undefined, scheme),
    entry(tabColouredPill, "color", "black", undefined, scheme),
    entry(whiteTextTabPill, "color", "white", undefined, scheme),
    entry(indicated, "border-bottom-color", tokens.accent, atIndicator, scheme),
    entry(indicated, "opacity", "1", atIndicator, scheme),
    entry(indicated, "border-bottom-color", "transparent", undefined, scheme),
    entry(indicatedPills, "background-color", tokens.segment, atIndicator, scheme),
    entry(indicatedPills, "background-color", "transparent", undefined, scheme),
    entry(indicatedTabColouredPill, "background-color", "navy", atIndicator, scheme),
    entry(indicatedTabColouredPill, "color", "white", undefined, scheme),
    entry(outline, "background-color", tokens.surface, undefined, scheme),
    entry(outline, "border-top-color", tokens.muted, undefined, scheme),
    entry(outline, "border-bottom-color", tokens.muted, atList, scheme),
    entry(defaultTabInPills, "border-bottom-color", tokens.accent, undefined, scheme),
    entry(defaultListInPills, "border-bottom-color", tokens.border, atList, scheme),
    entry(pillBesideLine, "background-color", tokens.segment, undefined, scheme),
    entry(pillBesideLine, "color", tokens.segmentForeground, undefined, scheme),
    entry(pillBesideLine, "opacity", "0", atIndicator, scheme),
    entry(colouredPillBesideLine, "background-color", testColours.salmon, undefined, scheme),
    entry(colouredPillBesideLine, "color", "black", undefined, scheme),
    entry(tabColouredPillBesideLine, "background-color", testColours.salmon, undefined, scheme),
    entry(tabColouredPillBesideLine, "color", "black", undefined, scheme),
    entry(lineBesidePill, "border-bottom-color", testColours.salmon, undefined, scheme),
    entry(lineBesidePill, "color", tokens.foreground, undefined, scheme),
    entry(lineBesidePill, "opacity", "0", atIndicator, scheme),
  ];
}

const { line, border } = tabsReference;

function radiiIn(scheme: Scheme): LookEntry[] {
  const radius = (fixture: LookFixture, value: string, spot?: Spot) =>
    entry(fixture, "border-top-left-radius", value, spot, scheme);
  return [
    radius(indicatedPills, "1.75rem", atList),
    radius(roundedPills, "0.5rem"),
    radius(roundedPills, "0.75rem", atList),
    radius(roundedPills, "0.5rem", atIndicator),
    ...[unstyledPills, unstyledRoundedPills].flatMap((fixture) => [
      radius(fixture, "0px"),
      radius(fixture, "0px", atList),
      radius(fixture, "0px", atIndicator),
    ]),
    radius(unstyledParts, "0px"),
    radius(unstyledParts, "0px", atList),
    radius(unstyledRoundedParts, "0px"),
    radius(unstyledRoundedParts, "0px", atList),
  ];
}

export const tabsLook: LookSpec = [
  ...schemes.flatMap(coloursIn),
  entry(selected, "border-bottom-width", border, atList),
  entry(selected, "border-bottom-width", line),
  entry(selected, "height", tabsReference.height),
  entry(selected, "padding-inline-start", tabsReference.paddingInline),
  entry(selected, "font-size", tabsReference.fontSize),
  entry(selected, "font-weight", tabsReference.fontWeight),
  entry(resting, "opacity", statuses.hoveredOpacity, { at: firstTab, state: "hover" }),
  entry(selected, "opacity", "1", { at: firstTab, state: "hover" }),
  entry(disabled, "opacity", statuses.disabledOpacity, { at: firstTab, state: "hover" }),
  entry(selectedDisabled, "opacity", statuses.disabledOpacity),
  ...schemes.map((scheme) =>
    entry(selectedDisabled, "opacity", statuses.disabledOpacity, { state: "hover" }, scheme),
  ),
  entry(selected, "transition-property", tabsReference.transition.property),
  entry(selected, "transition-duration", tabsReference.transition.duration),
  entry(vertical, "border-left-width", border, atList),
  entry(vertical, "border-right-width", "0px", atList),
  entry(vertical, "border-left-width", line),
  entry(right, "border-right-width", border, atList),
  entry(right, "border-left-width", "0px", atList),
  entry(right, "border-right-width", line),
  entry(inverted, "border-top-width", border, atList),
  entry(inverted, "border-bottom-width", "0px", atList),
  entry(inverted, "border-top-width", line),
  entry(pills, "padding-inline-start", tabsReference.pillsPadding, atList),
  entry(pills, "border-top-left-radius", tabsReference.pillRadius),
  ...schemes.flatMap(radiiIn),
  entry(memberRadius, "border-top-left-radius", "0.125rem"),
  entry(indicated, "border-bottom-width", line, atIndicator),
  entry(indicatedPills, "border-top-left-radius", tabsReference.pillRadius, atIndicator),
  entry(indicated, "border-top-width", "0px", atIndicator),
  entry(indicatedInverted, "border-top-width", line, atIndicator),
  entry(indicatedInverted, "border-bottom-width", "0px", atIndicator),
  entry(indicatedVertical, "border-left-width", line, atIndicator),
  entry(indicatedVertical, "border-right-width", "0px", atIndicator),
  entry(indicatedRight, "border-right-width", line, atIndicator),
  entry(indicatedRight, "border-left-width", "0px", atIndicator),
  entry(outline, "border-top-width", border),
  entry(outline, "border-bottom-width", "0px"),
  entry(outline, "border-top-left-radius", tabsReference.radius),
  entry(outline, "border-bottom-width", border, atList),
  entry(verticalOutline, "border-right-width", border, atList),
  entry(verticalOutline, "border-left-width", "0px", atList),
  entry(verticalOutline, "border-left-width", border),
  entry(verticalOutline, "border-right-width", "0px"),
  entry(verticalOutline, "border-top-left-radius", tabsReference.radius),
  entry(verticalOutline, "border-end-end-radius", "0px"),
  entry(rightOutline, "border-left-width", border, atList),
  entry(rightOutline, "border-right-width", "0px", atList),
  entry(rightOutline, "border-right-width", border),
  entry(rightOutline, "border-left-width", "0px"),
  entry(rightOutline, "border-end-end-radius", tabsReference.radius),
  entry(rightOutline, "border-top-left-radius", "0px"),
  entry(defaultTabInPills, "border-bottom-width", line),
  entry(outlineTabInPills, "border-top-width", border),
  entry(outlineTabInPills, "border-bottom-width", "0px"),
  entry(outlineTabInPills, "border-top-left-radius", tabsReference.radius),
  entry(outlineTabInVertical, "border-left-width", "0px"),
  entry(outlineTabInVertical, "border-right-width", border),
  entry(defaultListInPills, "border-bottom-width", border, atList),
  entry(pillsListInDefault, "border-bottom-width", "0px", atList),
  entry(grown, "flex-grow", "1"),
  entry(verticalGrown, "height", tabsReference.height),
  entry(centred, "justify-content", "center", atList),
];
