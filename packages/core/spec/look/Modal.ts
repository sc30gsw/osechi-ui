import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const modal = (props: Partial<PropsOf<"Modal">> = {}) =>
  fixture("Modal", { label: "Dialog", opened: true, ...props }, "Body");

const withFooter = (props: Partial<PropsOf<"Modal">> = {}) =>
  fixture("Modal.Root", { opened: true, ...props }, [
    fixture("Modal.Content", {}, [
      fixture("Modal.Body", {}, "Body"),
      fixture("Modal.Footer", {}, "Footer"),
    ]),
  ]);

const content = { at: { part: "content" }, media: { width: "wide" } } as const;

const atPart = (part: string, property: LookProperty, value: string) =>
  looks(modal(), property, value, undefined, { at: { part } });

export const modalLook: LookSpec = [
  looks(modal(), "width", "28rem", undefined, content),
  looks(modal({ size: "xs" }), "width", "20rem", undefined, content),
  looks(modal({ size: "sm" }), "width", "24rem", undefined, content),
  looks(modal({ size: "md" }), "width", "28rem", undefined, content),
  looks(modal({ size: "lg" }), "width", "32rem", undefined, content),
  looks(modal({ size: "xl" }), "width", "36rem", undefined, content),
  ...schemes.flatMap((scheme) => {
    const { overlay, foreground, muted, overlayShadow } = visualReference[scheme];
    const inScheme = (part: string, property: LookProperty, value: string) =>
      looks(modal(), property, value, undefined, { at: { part }, scheme });
    return [
      inScheme("content", "background-color", overlay),
      inScheme("content", "box-shadow", overlayShadow),
      inScheme("header", "background-color", overlay),
      looks(withFooter(), "background-color", overlay, undefined, {
        at: { of: "Modal.Footer", part: "root" },
        scheme,
      }),
      inScheme("title", "color", foreground),
      inScheme("body", "color", muted),
      inScheme("close", "background-color", "transparent"),
      inScheme("close", "box-shadow", "none"),
    ];
  }),
  atPart("content", "border-top-left-radius", "1.5rem"),
  atPart("content", "border-top-width", "0px"),
  atPart("header", "padding-top", "1.5rem"),
  atPart("header", "padding-inline-start", "1.5rem"),
  atPart("body", "padding-bottom", "1.5rem"),
  atPart("title", "font-size", "1rem"),
  atPart("title", "font-weight", "500"),
  atPart("title", "line-height", "1.5rem"),
  atPart("body", "font-size", "0.875rem"),
  atPart("content", "transition-duration", "250ms"),
  atPart("content", "transition-timing-function", "cubic-bezier(0.25, 0.46, 0.45, 0.94)"),
  atPart("overlay", "transition-duration", "150ms"),
  atPart("overlay", "transition-timing-function", "cubic-bezier(0, 0, 0.2, 1)"),
  looks(modal({ fullScreen: true }), "box-shadow", "none", undefined, { at: { part: "content" } }),
  looks(modal(), "transition-duration", "0s", undefined, {
    at: { part: "content" },
    media: { reducedMotion: true },
  }),
];
