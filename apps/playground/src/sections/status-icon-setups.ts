import type { WorkStatus } from "@osechi/animated";

export const statusIconSectionId = "status-marks";

export const statusIconButtons = {
  Wait: "waiting",
  Run: "running",
  Finish: "done",
  Fail: "failed",
  Cancel: "cancelled",
} as const satisfies Record<string, WorkStatus>;

export type StatusIconButton = keyof typeof statusIconButtons;

export const statusIconToggles = ["At 60%", "Large", "Own colour", "Text tells it"] as const;

export type StatusIconToggle = (typeof statusIconToggles)[number];
