import { expect } from "vite-plus/test";

export function pinnedAction(name: string): unknown {
  return expect.stringMatching(new RegExp(`^${name}@[0-9a-f]{40}$`));
}
