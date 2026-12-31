import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, separatorReference, visualReference } from "#/spec/look/reference.ts";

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

export const splitterLook: LookSpec = [
  atPart("handle", "width", "2px"),
  atPart("handle", "cursor", "col-resize"),
  atPart("handle", "cursor", "row-resize", { orientation: "vertical" }),
  atPart("thumb", "width", "12px"),
  atPart("thumb", "height", "60px"),
  atPart("thumb", "width", "60px", { orientation: "vertical" }),
  atPart("thumb", "height", "12px", { orientation: "vertical" }),
  ...schemes.flatMap((scheme) => [
    looks(splitter(), "background-color", separatorReference.color[scheme], undefined, {
      at: { part: "handle" },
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
    looks(splitter(), "color", visualReference[scheme].muted, undefined, {
      at: { part: "thumb" },
      scheme,
    }),
    looks(splitter(), "border-top-color", visualReference[scheme].border, undefined, {
      at: { part: "thumb" },
      scheme,
    }),
  ]),
];
