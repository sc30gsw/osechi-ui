import type { HoldConfirmProps } from "@osechi/animated";

export const holdConfirmSectionId = "button-to-hold";

export const holdConfirmTexts = {
  label: "Delete project",
  hint: "Hold to delete",
  pending: "Deleting",
  done: "Deleted",
  failed: "Not deleted",
  quiet: "Empty the bin",
  held: "Publish",
} as const;

export const holdConfirmSetups = {
  "Long hold": { holdDuration: 8000 },
  "Stay done": { resetAfter: Infinity },
  "Light look": { variant: "light" },
  Gradient: { variant: "gradient", gradient: { from: "red", to: "orange", deg: 90 } },
  "Yellow, text by contrast": { color: "yellow", autoContrast: true },
  "Dots while it runs": { loaderProps: { type: "dots" } },
  "Parts at both ends": { fullWidth: true, justify: "space-between", rightSection: "⌛" },
  Large: { size: "lg" },
  Square: { radius: 0 },
  "Full width": { fullWidth: true },
  Disabled: { disabled: true },
} as const satisfies Readonly<Record<string, Partial<HoldConfirmProps>>>;

export const heldStatuses = ["idle", "pending", "done", "failed"] as const;
