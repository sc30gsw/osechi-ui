type ChangeSource = "mouse" | "touch" | "pen" | "keyboard" | "virtual" | "programmatic" | "agent";

export type ChangeDetails<Reason extends string> = {
  /** Why the value changes. */
  readonly reason: Reason;
  /** What caused the change. Read it for analytics, never to decide behaviour. */
  readonly source: ChangeSource;
  /** Keeps the value as it is, when `onChange` calls it before it returns. A controlled component changes only when its `value` does, so `cancel()` there only tells the behaviour layer that the request is refused. */
  readonly cancel: () => void;
};
