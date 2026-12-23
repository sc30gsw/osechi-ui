export type TimerSignal = "start" | "stop" | "toggle" | "restart" | "retime";

export type TimerWork = "schedule" | "cancel" | "none";

export function timerWork(running: boolean, signal: TimerSignal): TimerWork {
  switch (signal) {
    case "start":
      return running ? "none" : "schedule";
    case "stop":
      return running ? "cancel" : "none";
    case "toggle":
      return running ? "cancel" : "schedule";
    case "restart":
      return "schedule";
    case "retime":
      return running ? "schedule" : "none";
  }
}
