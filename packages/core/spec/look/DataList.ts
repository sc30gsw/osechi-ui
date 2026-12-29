import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const row = () =>
  fixture("DataList.Item", {}, [
    fixture("DataList.ItemLabel", {}, "Status"),
    fixture("DataList.ItemValue", {}, "Paid"),
  ]);

const list = (props: PropsOf<"DataList"> = {}) => fixture("DataList", props, [row()]);

const atPart = (
  part: string,
  property: LookProperty,
  value: string,
  props?: PropsOf<"DataList">,
): LookEntry => looks(list(props), property, value, undefined, { at: { part } });

export const dataListLook: LookSpec = [
  looks(list(), "font-size", "0.875rem"),
  looks(list({ size: "lg" }), "font-size", "1.125rem"),
  looks(list({ size: 20 }), "font-size", "20px"),
  atPart("itemLabel", "width", "120px"),
  atPart("itemLabel", "width", "200px", { labelWidth: 200 }),
  atPart("item", "column-gap", "0.625rem"),
  ...schemes.flatMap((scheme) =>
    (
      [
        ["itemLabel", visualReference[scheme].muted],
        ["itemValue", visualReference[scheme].foreground],
      ] as const
    ).map(([part, color]) => looks(list(), "color", color, undefined, { at: { part }, scheme })),
  ),
];
