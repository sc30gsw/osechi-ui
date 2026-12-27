import { createEnv } from "#/src/env.ts";

export function createPanelDuration(): (duration: number | undefined) => string | undefined {
  const env = createEnv();
  return (duration) => {
    if (env() === "test") return "0ms";
    return duration !== undefined && Number.isFinite(duration) && duration >= 0
      ? `${duration}ms`
      : undefined;
  };
}
