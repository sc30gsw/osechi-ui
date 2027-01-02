import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec, Props } from "#/spec/format.ts";
import { schemes, separatorReference, visualReference } from "#/spec/look/reference.ts";

const actionBar = (props: Props = {}) =>
  unbuilt(
    "ActionBar",
    { opened: true, withinPortal: false, transitionProps: { duration: 0 }, ...props },
    [
      fixture("Box", {}, "3 selected"),
      unbuilt("ActionBarDivider", {}),
      unbuilt("ActionBarCloseButton", {}),
    ],
  );

const bar = actionBar();
const bordered = actionBar({ withBorder: true });
const divider = { at: { of: "ActionBarDivider", part: "root" } } as const;
const closeButton = { at: { of: "ActionBarCloseButton", part: "root" } } as const;

export const actionBarLook: LookSpec = [
  looks(bar, "border-top-left-radius", "1.5rem"),
  looks(bar, "border-top-width", "0px"),
  looks(bar, "padding-top", "8px"),
  looks(bar, "padding-inline-start", "12px"),
  looks(bar, "column-gap", "12px"),
  looks(bordered, "border-top-width", "1px"),
  looks(bar, "width", separatorReference.thickness, undefined, divider),
  looks(bar, "width", "1.75rem", undefined, closeButton),
  looks(bar, "transform", "scale(0.93)", undefined, { ...closeButton, state: "pressed" }),
  ...schemes.flatMap((scheme) => [
    looks(bar, "background-color", visualReference[scheme].overlay, undefined, { scheme }),
    looks(bar, "color", visualReference[scheme].foreground, undefined, { scheme }),
    looks(bar, "box-shadow", visualReference[scheme].overlayShadow, undefined, { scheme }),
    looks(bar, "background-color", separatorReference.color[scheme], undefined, {
      ...divider,
      scheme,
    }),
  ]),
];
