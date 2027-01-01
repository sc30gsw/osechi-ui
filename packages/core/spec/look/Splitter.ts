import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const splitter = (props: PropsOf<"Splitter"> = {}) =>
  fixture("Splitter", { h: 200, ...props }, [
    fixture("Splitter.Pane", { defaultSize: 50 }, "Files"),
    fixture("Splitter.Pane", { defaultSize: 50 }, "Editor"),
  ]);

const atPart = (
  part: string,
  property: LookProperty,
  value: string,
  props?: PropsOf<"Splitter">,
): LookEntry => looks(splitter(props), property, value, undefined, { at: { part } });

const dots = { handleVariant: "dots" } as const;

export const splitterLook: LookSpec = [
  atPart("handle", "width", "1px"),
  atPart("handle", "cursor", "col-resize"),
  atPart("handle", "cursor", "row-resize", { orientation: "vertical" }),
  atPart("thumb", "width", "4px"),
  atPart("thumb", "height", "24px"),
  atPart("thumb", "width", "24px", { orientation: "vertical" }),
  atPart("thumb", "height", "4px", { orientation: "vertical" }),
  atPart("thumb", "width", "12px", dots),
  atPart("thumb", "height", "60px", dots),
  atPart("thumb", "width", "60px", { ...dots, orientation: "vertical" }),
  atPart("thumb", "height", "12px", { ...dots, orientation: "vertical" }),
  ...schemes.flatMap((scheme) => [
    looks(splitter(), "background-color", visualReference[scheme].border, undefined, {
      at: { part: "handle" },
      scheme,
    }),
    looks(splitter(), "color", visualReference[scheme].muted, undefined, {
      at: { part: "thumb" },
      scheme,
    }),
    looks(
      splitter({ handleColor: "blue" }),
      "background-color",
      visualReference[scheme].accent,
      undefined,
      {
        at: { part: "handle" },
        scheme,
      },
    ),
    looks(splitter(dots), "color", visualReference[scheme].muted, undefined, {
      at: { part: "thumb" },
      scheme,
    }),
    looks(splitter(dots), "border-top-color", visualReference[scheme].border, undefined, {
      at: { part: "thumb" },
      scheme,
    }),
  ]),
];
