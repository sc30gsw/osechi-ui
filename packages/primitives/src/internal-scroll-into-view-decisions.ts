export type ScrollPhase = "idle" | "running" | "stopping";

export type ScrollSignal = "started" | "interrupted" | "frame" | "lastFrame" | "cancelled";

export type ScrollEnd = "finished" | "stopped";

export type ScrollStep = { readonly phase: ScrollPhase; readonly end?: ScrollEnd };

export function phaseAfter(phase: ScrollPhase, signal: ScrollSignal): ScrollStep {
  switch (signal) {
    case "started":
      return { phase: "running" };
    case "cancelled":
      return { phase: "idle" };
    case "interrupted":
      return { phase: phase === "running" ? "stopping" : phase };
    case "frame":
    case "lastFrame":
      if (phase === "stopping") return { phase: "idle", end: "stopped" };
      if (phase === "running" && signal === "lastFrame") return { phase: "idle", end: "finished" };
      return { phase };
  }
}
