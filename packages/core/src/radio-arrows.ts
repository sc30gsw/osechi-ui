import { holdsAModifier } from "#/src/modifier-keys.ts";
import { isRTL } from "#/src/headless.ts";
import { radiosNamedAlike } from "#/src/radios-named-alike.ts";
import { stepPastDisabled } from "#/src/roving-step.ts";
import { isShown } from "#/src/step-over-disabled.ts";

const arrows = new Set(["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"]);

export const takesFocus = (card: HTMLButtonElement) => !card.matches(":disabled") && isShown(card);

const cardsWithNoGroup = (card: HTMLButtonElement) =>
  card.name === "" ? [] : radiosNamedAlike(card, 'button[role="radio"]');

export type CardsOfAGroup = {
  readonly cards: () => readonly HTMLButtonElement[];
  readonly pressByKey: (card: HTMLButtonElement, byTheUser: boolean) => void;
};

export function chooseByArrow(
  event: KeyboardEvent & { currentTarget: HTMLButtonElement },
  group: CardsOfAGroup | undefined,
): void {
  const { currentTarget: card, key } = event;
  if (holdsAModifier(event)) return;
  if (!arrows.has(key)) return;
  const cards = group?.cards() ?? cardsWithNoGroup(card);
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
  const reached = cards[step.to];
  if (reached === undefined) return;
  reached.focus();
  if (group === undefined) reached.click();
  else group.pressByKey(reached, event.isTrusted);
}
