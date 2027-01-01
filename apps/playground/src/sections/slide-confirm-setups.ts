import type { SlideConfirmProps } from "@osechi/animated";

export const slideConfirmSectionId = "button-to-slide";

export const slideConfirmTexts = {
  label: "Slide to pay",
  hint: "Press again to pay",
  pending: "Paying",
  done: "Paid",
  failed: "Not paid",
  quiet: "Slide to unlock",
  held: "Slide to publish",
} as const;

export const slideConfirmSetups = {
  "Ends at the half": { confirmThreshold: 0.5 },
  "Stay done": { resetAfter: Infinity },
  "Icon of the app": { icon: "¥" },
  "Yellow, text by contrast": { color: "yellow", autoContrast: true },
  Large: { size: "xl" },
  Square: { radius: 0 },
  "Full width": { fullWidth: true },
  Disabled: { disabled: true },
} as const satisfies Readonly<Record<string, Partial<SlideConfirmProps>>>;

export const slideConfirmStatuses = ["idle", "pending", "done", "failed"] as const;
