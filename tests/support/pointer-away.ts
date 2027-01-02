import { commands } from "vite-plus/test/browser";

export async function startWithNoPointer(): Promise<void> {
  await commands.releasePress();
  await commands.takePointerAway();
}

await startWithNoPointer();
