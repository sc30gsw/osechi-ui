export type MenuTrigger = "click" | "hover" | "click-hover";

type PointerAsk = "target-enter" | "target-leave" | "dropdown-enter" | "dropdown-leave";

export type MenuAsk = PointerAsk | "target-press" | "item-press" | "dismissal" | "agent-open";

export type MenuState = { readonly opened: boolean; readonly pinned: boolean };

export type MenuSettings = { readonly trigger: MenuTrigger; readonly disabled: boolean };

export type MenuAnswer = {
  readonly does: "open" | "close" | "open-later" | "close-later" | "nothing";
  readonly pinned: boolean;
};

function answerToAPress({ opened, pinned }: MenuState, trigger: MenuTrigger): MenuAnswer {
  if (trigger === "click") return { does: opened ? "close" : "open", pinned: false };
  if (trigger === "hover") return { does: "nothing", pinned };
  return { does: opened ? "nothing" : "open-later", pinned: true };
}

function answerToThePointer(
  ask: PointerAsk,
  { opened, pinned }: MenuState,
  trigger: MenuTrigger,
): MenuAnswer {
  if (trigger === "click") return { does: "nothing", pinned };
  if (ask === "target-enter" || ask === "dropdown-enter")
    return { does: "open-later", pinned: opened && pinned };
  const stays = ask === "target-leave" && pinned;
  return { does: stays ? "nothing" : "close-later", pinned };
}

export function menuAnswer(
  ask: MenuAsk,
  state: MenuState,
  { trigger, disabled }: MenuSettings,
): MenuAnswer {
  if (disabled) return { does: "nothing", pinned: state.pinned };
  switch (ask) {
    case "target-press":
      return answerToAPress(state, trigger);
    case "item-press":
    case "dismissal":
      return { does: "close", pinned: false };
    case "agent-open":
      return { does: "open", pinned: state.pinned };
    default:
      return answerToThePointer(ask, state, trigger);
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
