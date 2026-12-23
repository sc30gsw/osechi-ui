import { expect, test } from "vite-plus/test";
import {
  phaseAfter,
  type ScrollPhase,
  type ScrollSignal,
  type ScrollStep,
} from "#/src/internal-scroll-into-view-decisions.ts";

const after: Record<ScrollSignal, Record<ScrollPhase, ScrollStep>> = {
  started: {
    idle: { phase: "running" },
    running: { phase: "running" },
    stopping: { phase: "running" },
  },
  interrupted: {
    idle: { phase: "idle" },
    running: { phase: "stopping" },
    stopping: { phase: "stopping" },
  },
  frame: {
    idle: { phase: "idle" },
    running: { phase: "running" },
    stopping: { phase: "idle", end: "stopped" },
  },
  lastFrame: {
    idle: { phase: "idle" },
    running: { phase: "idle", end: "finished" },
    stopping: { phase: "idle", end: "stopped" },
  },
  cancelled: {
    idle: { phase: "idle" },
    running: { phase: "idle" },
    stopping: { phase: "idle" },
  },
};

test.each(
  Object.entries(after).flatMap(([signal, phases]) =>
    Object.entries(phases).map(([phase, step]) => [signal, phase, step] as const),
  ),
)("%s from %s", (signal, phase, step) => {
  expect(phaseAfter(phase as ScrollPhase, signal as ScrollSignal)).toEqual(step);
});
