import type { Page } from "playwright";

const keysThatScroll = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];

function holdTheKeysScroll(scrollKeys: readonly string[]) {
  let prevented: boolean | undefined;
  const onKeyDown = (event: KeyboardEvent) => {
    prevented = event.defaultPrevented;
    if (!prevented && scrollKeys.includes(event.key)) event.preventDefault();
  };
  window.addEventListener("keydown", onKeyDown, { once: true });
  return {
    end: () => {
      window.removeEventListener("keydown", onKeyDown);
      return prevented;
    },
  };
}

export async function pressKey(page: Page, key: string): Promise<boolean> {
  const hold = await page.evaluateHandle(holdTheKeysScroll, keysThatScroll);
  await page.keyboard.press(key);
  const prevented = await hold.evaluate(({ end }) => end());
  await hold.dispose();
  if (prevented === undefined) {
    throw new Error(
      `${key} never reached the window as a keydown, so the drive cannot tell whether the page handled it.`,
    );
  }
  return prevented;
}
