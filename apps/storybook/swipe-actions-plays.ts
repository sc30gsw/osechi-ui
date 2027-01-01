import { expect, fireEvent, waitFor } from "storybook/test";
import { drawnIn } from "#/popover-plays.ts";

const longerThanASpeedLasts = 1000;

export async function pullRow(content: HTMLElement, x: number): Promise<void> {
  const { left, top, width, height } = content.getBoundingClientRect();
  const from = { clientX: left + width / 2, clientY: top + height / 2 };
  const at = { pointerId: 1, isPrimary: true, button: 0 };
  const tell = async (type: string, clientX: number, after: number) => {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      ...at,
      clientX,
      clientY: from.clientY,
    });
    Object.defineProperty(event, "timeStamp", { value: performance.now() + after });
    await fireEvent(content, event);
  };
  await tell("pointerdown", from.clientX, 0);
  await tell("pointermove", from.clientX + x, longerThanASpeedLasts);
  await tell("pointerup", from.clientX + x, 2 * longerThanASpeedLasts);
  await fireEvent.click(content, { detail: 1 });
}

export async function showsItsActions(actions: HTMLElement, isShown: boolean): Promise<void> {
  if (isShown) await drawnIn(actions);
  else await waitFor(() => expect(actions).not.toBeVisible());
}
