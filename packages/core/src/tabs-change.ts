import type { ChangeDetails } from "#/src/change-details.ts";

export type TabsChangeReason =
  | "item-press"
  | "list-navigation"
  | "find-in-page"
  | "item-removed"
  | "imperative";

export type TabsChangeDetails = ChangeDetails<TabsChangeReason>;
