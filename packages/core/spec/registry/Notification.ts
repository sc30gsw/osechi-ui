import { notificationLook } from "#/spec/look/Notification.ts";
import { notificationSpec } from "#/spec/Notification.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const notificationRows = {
  Notification: { function: { written: notificationSpec }, look: { written: notificationLook } },
} as const satisfies RegistryRows;

type Own = typeof notificationRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
