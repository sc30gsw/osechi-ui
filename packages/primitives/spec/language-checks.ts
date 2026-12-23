import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";
import { nextTask } from "#/spec/scroll.ts";

type LanguageMember = "language" | "languages";

export async function languageChanges<K extends LanguageMember>(
  { replaced }: Pick<PrimitiveBrowserEnv, "replaced">,
  member: K,
  next: Navigator[K] | undefined,
): Promise<() => void> {
  const restore = replaced(navigator, member, next);
  window.dispatchEvent(new Event("languagechange"));
  await nextTask();
  return restore;
}

export async function followsUntilDisposed<K extends LanguageMember>(
  env: PrimitiveBrowserEnv,
  member: K,
  create: () => () => Navigator[K] | undefined,
  steps: readonly [first: Navigator[K], second: Navigator[K], unseen: Navigator[K]],
): Promise<void> {
  const [first, second, unseen] = steps;
  const restores = [env.replaced(navigator, member, first)];
  try {
    const value = env.mount(create);
    const seen = [value()];
    restores.push(await languageChanges(env, member, second));
    seen.push(value());
    env.unmount();
    restores.push(await languageChanges(env, member, unseen));
    seen.push(value());
    expect(seen).toEqual([first, second, second]);
  } finally {
    for (const restore of restores.reverse()) restore();
  }
}
