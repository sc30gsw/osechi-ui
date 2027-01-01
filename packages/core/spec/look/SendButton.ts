import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { motion } from "#/spec/look/reference.ts";

const button = (props: Partial<PropsOf<"SendButton">> = {}) =>
  fixture(
    "SendButton",
    {
      pendingLabel: "Sending",
      doneLabel: "Sent",
      failedLabel: "Not sent",
      onSend: () => undefined,
      ...props,
    } as PropsOf<"SendButton">,
    "Send",
  );

const narrow = { media: { width: "narrow" } } as const;
const shape = { pseudo: "::before" } as const;
const clear = "rgba(0, 0, 0, 0)";

export const sendButtonLook: LookSpec = [
  looks(button(), "height", "2.5rem", undefined, narrow),
  looks(button({ size: "md" }), "height", "2.75rem", undefined, narrow),
  looks(button(), "border-top-left-radius", "1.5rem"),
  looks(button({ status: "pending" }), "cursor", "default"),
  looks(button({ status: "done" }), "cursor", "default"),
  looks(button(), "opacity", "0", undefined, shape),
  looks(button({ status: "pending" }), "background-color", clear),
  looks(button({ variant: "outline", status: "pending" }), "border-top-color", clear),
  looks(button({ status: "pending" }), "transform", "none", undefined, { state: "pressed" }),
  looks(button({ variant: "transparent", status: "done" }), "opacity", "1", undefined, {
    state: "hover",
  }),
  looks(button({ status: "pending" }), "opacity", "1", undefined, shape),
  looks(button(), "transition-property", "width", undefined, shape),
  looks(button(), "transition-timing-function", motion.out, undefined, shape),
];
