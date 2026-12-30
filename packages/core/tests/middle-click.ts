import { userEvent } from "vite-plus/test/browser";

export async function opensOnAMiddleClick(link: Element): Promise<boolean> {
  const heard = new Promise<boolean>((resolve) =>
    window.addEventListener(
      "auxclick",
      (event) => {
        resolve(!event.defaultPrevented && event.composedPath().includes(link));
        event.preventDefault();
      },
      { once: true },
    ),
  );
  await userEvent.click(link, { button: "middle", force: true });
  return heard;
}
