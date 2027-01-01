import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import { fieldOnASurface, schemes, visualReference } from "#/spec/look/reference.ts";

const drawer = (props: Partial<PropsOf<"Drawer">> = {}) =>
  fixture("Drawer", { label: "Dialog", opened: true, ...props }, "Body");

const aroundAField = fixture("Drawer", { label: "Dialog", opened: true }, [fixture("Input")]);

const content = { at: { part: "content" }, media: { width: "wide" } } as const;

const atPart = (part: string, property: LookProperty, value: string) =>
  looks(drawer(), property, value, undefined, { at: { part } });

export const drawerLook: LookSpec = [
  looks(drawer({ size: "xs" }), "width", "20rem", undefined, content),
  looks(drawer({ size: "sm" }), "width", "23.75rem", undefined, content),
  looks(drawer(), "width", "27.5rem", undefined, content),
  looks(drawer({ size: "lg" }), "width", "38.75rem", undefined, content),
  looks(drawer({ size: "xl" }), "width", "48.75rem", undefined, content),
  ...schemes.flatMap((scheme) => {
    const { overlay, foreground, muted, overlayShadow } = visualReference[scheme];
    const field = { at: { of: "Input", part: "input" }, scheme } as const;
    const inScheme = (part: string, property: LookProperty, value: string) =>
      looks(drawer(), property, value, undefined, { at: { part }, scheme });
    return [
      looks(aroundAField, "background-color", fieldOnASurface(scheme).background, undefined, field),
      looks(aroundAField, "box-shadow", fieldOnASurface(scheme).line, undefined, field),
      inScheme("content", "background-color", overlay),
      inScheme("content", "box-shadow", overlayShadow),
      inScheme("header", "background-color", overlay),
      inScheme("title", "color", foreground),
      inScheme("body", "color", muted),
      inScheme("close", "background-color", "transparent"),
      inScheme("close", "box-shadow", "none"),
    ];
  }),
  atPart("content", "border-top-left-radius", "0px"),
  looks(drawer({ position: "bottom" }), "border-top-left-radius", "1rem", undefined, {
    at: { part: "content" },
  }),
  atPart("header", "padding-top", "1.5rem"),
  atPart("body", "padding-bottom", "1.5rem"),
  atPart("title", "font-size", "1rem"),
  atPart("title", "font-weight", "500"),
  atPart("body", "font-size", "0.875rem"),
  looks(drawer({ withHandle: true, position: "bottom" }), "width", "2.25rem", undefined, {
    at: { part: "handle" },
  }),
  looks(drawer({ withHandle: true, position: "bottom" }), "height", "0.25rem", undefined, {
    at: { part: "handle" },
  }),
];
