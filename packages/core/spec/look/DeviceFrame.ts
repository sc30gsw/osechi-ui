import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const browser = fixture("DeviceFrame", { device: "browser", address: "example.com" });

const inACard = fixture("Card", {}, [fixture("DeviceFrame", {}, [fixture("Input")])]);

export const deviceFrameLook: LookSpec = schemes.flatMap((scheme) => {
  const { background, border, foreground, surface, surfaceShadow } = visualReference[scheme];
  const field = { at: { of: "Input", part: "input" }, scheme } as const;
  return [
    looks(browser, "border-top-color", border, undefined, { at: { part: "frame" }, scheme }),
    looks(browser, "background-color", surface, undefined, { at: { part: "address" }, scheme }),
    looks(browser, "color", foreground, undefined, { at: { part: "address" }, scheme }),
    looks(browser, "background-color", background, undefined, { at: { part: "screen" }, scheme }),
    looks(browser, "color", foreground, undefined, { at: { part: "screen" }, scheme }),
    looks(inACard, "background-color", surface, undefined, field),
    looks(inACard, "box-shadow", surfaceShadow, undefined, field),
  ];
});
