export type SwipeActionsOpened = {
  /** The `value` of the row. */
  readonly value: string;
  /** The side whose actions show. */
  readonly side: "start" | "end";
};

export type WorkStatus = "waiting" | "running" | "done" | "failed" | "cancelled";
