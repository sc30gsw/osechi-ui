import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

export function loggedDuring(
  { replaced }: Pick<PrimitiveBrowserEnv, "replaced">,
  run: () => void,
): unknown[][] {
  const lines: unknown[][] = [];
  const restore = replaced(console, "log", (...line: unknown[]) => {
    lines.push(line);
  });
  try {
    run();
  } finally {
    restore();
  }
  return lines;
}
