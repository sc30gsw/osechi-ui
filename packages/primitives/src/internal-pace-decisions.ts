export type Pacing = "debouncedCall" | "debouncedValue" | "throttle";

export type Pace = {
  readonly phase: "idle" | "cooling" | "queued" | "surplus";
  readonly limited: boolean;
};

export type PaceSignal =
  | { readonly kind: "called"; readonly leading: boolean; readonly limit: boolean }
  | { readonly kind: "quietEnded" }
  | { readonly kind: "limitEnded" }
  | { readonly kind: "flushed" }
  | { readonly kind: "cancelled" };

export type PaceStep = {
  readonly pace: Pace;
  readonly runs: boolean;
  readonly startsQuiet: boolean;
};

const idle = { phase: "idle", limited: false } as const;

export function waits(pace: Pace): boolean {
  return pace.phase === "queued" || pace.phase === "surplus";
}

function phaseAfterCall(
  pacing: Pacing,
  phase: Pace["phase"],
  leading: boolean,
): Exclude<Pace["phase"], "idle"> {
  if (phase === "idle") return leading ? "cooling" : "queued";
  if (phase !== "cooling") return phase;
  return pacing === "debouncedCall" ? "surplus" : "queued";
}

export function paceAfter(pacing: Pacing, pace: Pace, signal: PaceSignal): PaceStep {
  switch (signal.kind) {
    case "called": {
      const phase = phaseAfterCall(pacing, pace.phase, signal.leading);
      return {
        pace: { phase, limited: pace.limited || signal.limit },
        runs: pace.phase === "idle" && signal.leading,
        startsQuiet: pace.phase === "idle" || pacing !== "throttle",
      };
    }
    case "quietEnded": {
      const runs = pace.phase === "queued";
      const again = runs && pacing === "throttle";
      return {
        pace: again ? { phase: "cooling", limited: false } : idle,
        runs,
        startsQuiet: again,
      };
    }
    case "limitEnded":
      return waits(pace)
        ? { pace: idle, runs: true, startsQuiet: false }
        : { pace: { phase: pace.phase, limited: false }, runs: false, startsQuiet: false };
    case "flushed":
      return { pace: idle, runs: waits(pace), startsQuiet: false };
    case "cancelled":
      return { pace: idle, runs: false, startsQuiet: false };
  }
}
