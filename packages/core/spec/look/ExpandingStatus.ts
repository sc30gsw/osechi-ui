import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf, Scheme, State } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

type Spot = {
  readonly state?: State;
  readonly scheme?: Scheme;
  readonly part?: string;
  readonly media?: LookEntry["media"];
};

const entry =
  (props: Partial<PropsOf<"ExpandingStatus">> = {}) =>
  (property: LookProperty, value: string, { part = "surface", ...spot }: Spot = {}): LookEntry =>
    looks(
      fixture("ExpandingStatus", props, [
        fixture("ExpandingStatusTarget", {}, "Call 0:12"),
        fixture("ExpandingStatusDetails", {}, "Calling the front desk"),
      ]),
      property,
      value,
      undefined,
      { at: { part }, ...spot },
    );

const closed = entry();
const open = entry({ defaultOpened: true });

export const expandingStatusLook: LookSpec = [
  closed("height", "40px", { part: "summary" }),
  closed("height", "36px", { part: "summary", media: { width: "md" } }),
  closed("font-size", "14px"),
  closed("font-weight", "500", { part: "summary" }),
  closed("opacity", "1", { part: "summary" }),
  closed("cursor", "pointer", { part: "target" }),
  open("opacity", "0", { part: "summary" }),
  open("opacity", "1", { part: "details" }),
  open("padding-top", "16px", { part: "details" }),
  ...schemes.flatMap((scheme) => {
    const { foreground, overlay } = visualReference[scheme];
    return [
      closed("background-color", overlay, { scheme }),
      closed("color", foreground, { scheme }),
      open("background-color", overlay, { scheme }),
    ];
  }),
  ...schemes.map((scheme) =>
    open("color", visualReference[scheme].foreground, { scheme, part: "details" }),
  ),
  closed("outline-style", "none"),
  closed("outline-width", "2px"),
];
