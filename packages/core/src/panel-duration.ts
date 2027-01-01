import { createEnv } from "#/src/env.ts";

export function createPanelDuration(): (duration: number | undefined) => string | undefined {
  const env = createEnv();
  return (duration = Number.NaN) => {
    if (env() === "test") return "0ms";
    return Number.isFinite(duration) && duration >= 0 ? `${duration}ms` : undefined;
  };
}
