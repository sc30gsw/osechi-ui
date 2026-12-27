import { weekPickerSpec } from "#/spec/WeekPicker.ts";
import { weekPickerLook } from "#/spec/look/WeekPicker.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const weekPickerRows = {
  WeekPicker: {
    function: { written: weekPickerSpec },
    look: { written: weekPickerLook },
  },
} as const satisfies RegistryRows;

type Own = typeof weekPickerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
