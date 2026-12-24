import { expect, test } from "vite-plus/test";
import { type TimerSignal, type TimerWork, timerWork } from "#/src/internal-timer-decisions.ts";

const work: Record<TimerSignal, { running: TimerWork; stopped: TimerWork }> = {
  start: { running: "none", stopped: "schedule" },
  stop: { running: "cancel", stopped: "none" },
  toggle: { running: "cancel", stopped: "schedule" },
  restart: { running: "schedule", stopped: "schedule" },
  retime: { running: "schedule", stopped: "none" },
};

test.each(Object.entries(work))(
  "%s asks a running timer and a stopped one for different work, unless it is a restart",
  (signal, { running, stopped }) => {
    expect([
      timerWork(true, signal as TimerSignal),
      timerWork(false, signal as TimerSignal),
    ]).toEqual([running, stopped]);
  },
);
