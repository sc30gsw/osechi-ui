import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";

const code = (props: Partial<PropsOf<"QRCode">> = {}) =>
  fixture("QRCode", { value: "tea", logo: "Tea", ...props });

const logo = { at: { part: "logo" } } as const;

export const qrCodeLook: LookSpec = [
  looks(code(), "background-color", "#fff"),
  looks(code(), "background-color", "#fff", undefined, { scheme: "dark" }),
  looks(code(), "width", "160px"),
  looks(code(), "height", "160px"),
  looks(code({ size: 240 }), "width", "240px"),
  looks(code(), "background-color", "#fff", undefined, logo),
  looks(code(), "width", "40px", undefined, logo),
  looks(code(), "border-top-left-radius", "4px", undefined, logo),
];
