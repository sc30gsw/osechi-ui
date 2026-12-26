import { isRTL } from "#/src/headless.ts";
import { radiosNamedAlike } from "#/src/radios-named-alike.ts";
import { stepPastDisabled } from "#/src/roving-step.ts";

const arrows = new Set(["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"]);

export function chooseByArrow(event: KeyboardEvent & { currentTarget: HTMLButtonElement }): void {
  const { currentTarget: card, key } = event;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!arrows.has(key) || card.name === "") return;
  const cards = radiosNamedAlike(card, 'button[role="radio"]');
  const step = stepPastDisabled(
    cards.map((each) => each.matches(":disabled")),
    cards.indexOf(card),
    key,
    {
      vertical: key === "ArrowDown" || key === "ArrowUp",
      rightToLeft: isRTL(card),
      loop: true,
    },
    "everyMove",
  );
  if (!step.handled) return;
  event.preventDefault();
  cards[step.to]?.focus();
  cards[step.to]?.click();
}
