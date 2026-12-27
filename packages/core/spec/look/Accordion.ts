import { accordion, looks, testColours } from "#/spec/fixtures.ts";
import type { LookEntry, LookFixture, LookProperty, LookSpec, Scheme } from "#/spec/format.ts";
import {
  accordionReference as reference,
  schemes,
  separatorReference,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const control = { of: "AccordionControl", part: "root" } as const;
const chevron = { of: "AccordionControl", part: "chevron" } as const;
const item = { of: "AccordionItem", part: "root" } as const;
const panel = { of: "AccordionPanel", part: "root" } as const;
const content = { of: "AccordionPanel", part: "content" } as const;
const root = { part: "root" } as const;

type At =
  | typeof control
  | typeof chevron
  | typeof item
  | typeof panel
  | typeof content
  | typeof root;

function at(
  where: At,
  fixture: LookFixture,
  property: LookProperty,
  value: string,
  scheme: Scheme = "light",
  state?: "hover",
): LookEntry {
  return looks(fixture, property, value, undefined, {
    at: where,
    scheme,
    ...(state === undefined ? {} : { state }),
  });
}

const closed = accordion();
const open = accordion({ root: { defaultValue: "a" } });
const disabled = accordion({ firstControl: { disabled: true } });
const contained = accordion({ root: { variant: "contained" } });
const separated = accordion({ root: { variant: "separated" } });
const filled = accordion({ root: { variant: "filled", defaultValue: "a" } });
const colouredPanel = accordion({
  root: { defaultValue: "a" },
  firstPanel: { c: testColours.salmon },
});
const reducedMotion = { media: { reducedMotion: true } } as const;

const trigger = [
  at(control, closed, "padding-top", reference.padding),
  at(control, closed, "padding-inline-start", reference.padding),
  at(control, closed, "font-size", reference.fontSize),
  at(control, closed, "font-weight", reference.fontWeight),
  at(control, closed, "cursor", "pointer"),
  at(control, disabled, "opacity", statuses.disabledOpacity),
  at(control, disabled, "cursor", "not-allowed"),
  at(chevron, closed, "width", reference.indicator),
  at(chevron, closed, "transition-duration", reference.indicatorDuration),
  at(panel, open, "transition-property", reference.panelProperty),
  at(panel, open, "transition-duration", reference.panelDuration),
  at(content, open, "padding-inline-start", reference.padding),
  at(content, open, "padding-bottom", reference.padding),
  at(content, open, "padding-top", "0px"),
  at(content, open, "font-size", reference.fontSize),
  at(content, colouredPanel, "color", testColours.salmon),
  at(root, contained, "border-top-left-radius", reference.surfaceRadius),
  at(item, separated, "border-top-left-radius", reference.surfaceRadius),
  at(item, closed, "border-bottom-width", "1px"),
  at(item, separated, "border-bottom-width", "0px"),
  at(item, filled, "border-bottom-width", "0px"),
  looks(open, "transition-duration", "0s", undefined, { at: panel, ...reducedMotion }),
  looks(closed, "transition-duration", "0s", undefined, { at: chevron, ...reducedMotion }),
];

const colours = schemes.flatMap((scheme) => {
  const tokens = visualReference[scheme];
  return [
    at(control, closed, "color", tokens.foreground, scheme),
    at(chevron, closed, "color", tokens.muted, scheme),
    at(content, open, "color", tokens.muted, scheme),
    at(item, closed, "border-bottom-color", separatorReference.color[scheme], scheme),
    at(control, closed, "background-color", reference.surfaceSecondary[scheme], scheme, "hover"),
    at(control, contained, "background-color", tokens.neutral, scheme, "hover"),
    at(control, open, "background-color", "rgba(0, 0, 0, 0)", scheme, "hover"),
    at(root, contained, "background-color", tokens.surface, scheme),
    at(item, separated, "background-color", tokens.surface, scheme),
    at(item, filled, "background-color", reference.surfaceSecondary[scheme], scheme),
  ];
});

export const accordionLook: LookSpec = [...trigger, ...colours];
