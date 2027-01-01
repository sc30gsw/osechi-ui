import { drawnUntil } from "#/drawn-until.ts";

export const endsByHand = 600_000;

type Moving = Pick<DocumentOrShadowRoot | HTMLElement, "getAnimations">;

function transitionsOf(root: Moving): CSSTransition[] {
  return root.getAnimations().filter((animation) => animation instanceof CSSTransition);
}

async function started(element: Moving): Promise<CSSTransition[]> {
  await drawnUntil(() => transitionsOf(element).length > 0, "no transition has started");
  return transitionsOf(element);
}

export async function heldPartway(element: Moving, part = 0.5): Promise<void> {
  for (const transition of await started(element)) {
    transition.pause();
    transition.currentTime = part * Number(transition.effect?.getComputedTiming().endTime);
  }
}

export async function movedPartway(element: Moving, part = 0.5): Promise<void> {
  for (const transition of await started(element)) {
    await transition.ready;
    transition.currentTime = part * Number(transition.effect?.getComputedTiming().endTime);
  }
}

export async function ended(element: Moving): Promise<void> {
  for (let moving = await started(element); moving.length > 0; moving = transitionsOf(element)) {
    for (const transition of moving) transition.finish();
    await framesDrawn();
  }
}

export async function framesDrawn(count = 3): Promise<void> {
  for (let frame = 0; frame < count; frame += 1) await new Promise(requestAnimationFrame);
}

export async function atRest(): Promise<void> {
  await framesDrawn();
  const moving = transitionsOf(document);
  if (moving.length === 0) return;
  if (moving.some(({ playState }) => playState === "paused"))
    throw new Error("a transition is held partway, so the page never comes to rest: call ended.");
  for (const transition of moving) transition.finish();
  await atRest();
}
