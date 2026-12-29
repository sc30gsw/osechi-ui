export type MenuTrigger = "click" | "hover" | "click-hover";

export type MenuAsk =
  | "target-press"
  | "target-enter"
  | "target-leave"
  | "dropdown-enter"
  | "dropdown-leave"
  | "item-press"
  | "dismissal"
  | "agent-open";

export type MenuState = { readonly opened: boolean; readonly pinned: boolean };

export type MenuSettings = { readonly trigger: MenuTrigger; readonly disabled: boolean };

export type MenuAnswer = {
  readonly does: "open" | "close" | "open-later" | "close-later" | "nothing";
  readonly pinned: boolean;
};

export function menuAnswer(
  ask: MenuAsk,
  { opened, pinned }: MenuState,
  { trigger, disabled }: MenuSettings,
): MenuAnswer {
  const ignored: MenuAnswer = { does: "nothing", pinned };
  if (disabled) return ignored;
  switch (ask) {
    case "target-press":
      if (trigger === "click") return { does: opened ? "close" : "open", pinned: false };
      if (trigger === "hover") return ignored;
      return { does: opened ? "nothing" : "open-later", pinned: true };
    case "target-enter":
    case "dropdown-enter":
      return trigger === "click" ? ignored : { does: "open-later", pinned: opened && pinned };
    case "target-leave":
      return trigger === "click" || pinned ? ignored : { does: "close-later", pinned };
    case "dropdown-leave":
      return trigger === "click" ? ignored : { does: "close-later", pinned };
    case "item-press":
    case "dismissal":
      return { does: "close", pinned: false };
    case "agent-open":
      return { does: "open", pinned };
    default: {
      const exhaustive: never = ask;
      return exhaustive;
    }
  }
}

export function menuAfterDelay(
  asked: "open" | "close",
  { opened, pinned }: MenuState,
  { disabled }: MenuSettings,
): MenuAnswer {
  const changes = !disabled && opened !== (asked === "open");
  return {
    does: changes ? asked : "nothing",
    pinned: pinned && asked === "open" && (opened || changes),
  };
}
