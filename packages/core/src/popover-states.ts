export type PopoverAsk =
  | "target-press"
  | "context-press"
  | "outside-press"
  | "escape-inside"
  | "escape-elsewhere"
  | "back"
  | "agent-open"
  | "agent-close"
  | "group-close";

export type PopoverSettings = {
  readonly controlled: boolean;
  readonly disabled: boolean;
  readonly closeOnEscape: boolean;
  readonly closeOnClickOutside: boolean;
};

export type PopoverAnswer = {
  readonly asksFor: boolean | undefined;
  readonly dismisses: boolean;
  readonly returnsFocus: boolean;
};

const ignored: PopoverAnswer = { asksFor: undefined, dismisses: false, returnsFocus: false };

const changed = (asksFor: boolean): PopoverAnswer => ({ ...ignored, asksFor });

const dismissed = (returnsFocus: boolean): PopoverAnswer => ({
  asksFor: false,
  dismisses: true,
  returnsFocus,
});

export function isShown(opened: boolean, disabled: boolean): boolean {
  return opened && !disabled;
}

export function answerTo(
  ask: PopoverAsk,
  opened: boolean,
  { controlled, disabled, closeOnEscape, closeOnClickOutside }: PopoverSettings,
): PopoverAnswer {
  if (disabled) return ignored;
  switch (ask) {
    case "target-press":
      return controlled ? ignored : changed(!opened);
    case "outside-press":
      return opened && closeOnClickOutside ? dismissed(false) : ignored;
    case "escape-inside":
    case "back":
      return opened && closeOnEscape ? dismissed(true) : ignored;
    case "escape-elsewhere":
      return ignored;
    case "context-press":
    case "agent-open":
      return opened ? ignored : changed(true);
    case "agent-close":
    case "group-close":
      return opened ? changed(false) : ignored;
    default: {
      const exhaustive: never = ask;
      return exhaustive;
    }
  }
}
