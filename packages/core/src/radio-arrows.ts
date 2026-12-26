import { isRTL } from "#/src/headless.ts";
import { radiosNamedAlike } from "#/src/radios-named-alike.ts";
import { stepPastDisabled } from "#/src/roving-step.ts";
import { isShown } from "#/src/step-over-disabled.ts";

const arrows = new Set(["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"]);

export const takesFocus = (card: HTMLButtonElement) => !card.matches(":disabled") && isShown(card);

const cardsWithNoGroup = (card: HTMLButtonElement) =>
  card.name === "" ? [] : radiosNamedAlike(card, 'button[role="radio"]');

export function chooseByArrow(
  event: KeyboardEvent & { currentTarget: HTMLButtonElement },
  cardsOfTheGroup: readonly HTMLButtonElement[] | undefined,
): void {
  const { currentTarget: card, key } = event;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!arrows.has(key)) return;
  const cards = cardsOfTheGroup ?? cardsWithNoGroup(card);
  const step = stepPastDisabled(
    cards.map((each) => !takesFocus(each)),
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
