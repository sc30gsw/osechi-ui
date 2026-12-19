import type { ChangeDetails } from "#/src/change-details.ts";

/** @public */
export type TabsChangeReason =
  | "item-press"
  | "list-navigation"
  | "find-in-page"
  | "item-removed"
  | "imperative";

/** @public */
export type TabsChangeDetails = ChangeDetails<TabsChangeReason>;
