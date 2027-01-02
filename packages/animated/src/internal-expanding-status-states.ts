export type EscapePlace = "escape-inside" | "escape-nowhere" | "escape-elsewhere";

export type ExpandingStatusAsk = "target-press" | "card-press" | "outside-press" | EscapePlace;

export type ExpandingStatusSettings = {
  readonly closeOnClickOutside: boolean;
  readonly closeOnEscape: boolean;
};

export function askedFor(
  ask: ExpandingStatusAsk,
  opened: boolean,
  settings: ExpandingStatusSettings,
): boolean | undefined {
  if (ask === "target-press") return !opened;
  return opened && closes(ask, settings) ? false : undefined;
}

function closes(
  ask: Exclude<ExpandingStatusAsk, "target-press">,
  settings: ExpandingStatusSettings,
): boolean {
  switch (ask) {
    case "card-press":
      return true;
    case "outside-press":
      return settings.closeOnClickOutside;
    case "escape-inside":
    case "escape-nowhere":
      return settings.closeOnEscape;
    case "escape-elsewhere":
      return false;
  }
}
