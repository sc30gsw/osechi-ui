import type { Locator } from "playwright";

export function holdTheCircleAt(share: number): boolean {
  const circle = document
    .getAnimations()
    .find(({ effect }) =>
      (effect as KeyframeEffect).getKeyframes().some((frame) => "clipPath" in frame),
    );
  if (circle === undefined) return false;
  circle.pause();
  circle.currentTime = Number(circle.effect?.getTiming().duration) * share;
  return true;
}

export async function middleOf(button: Locator): Promise<{ x: number; y: number }> {
  const box = await button.boundingBox();
  if (box === null) throw new Error("the button is not drawn.");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
