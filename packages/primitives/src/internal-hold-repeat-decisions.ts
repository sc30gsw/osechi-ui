export type Hold = { readonly held: boolean; readonly count: number };

export type HoldSignal =
  | { readonly kind: "start" | "due" | "stop" }
  | { readonly kind: "triggered"; readonly repeats: boolean };

export type HoldCall = "onStart" | "onTrigger" | "onStop";

type HoldStep = {
  readonly hold: Hold;
  readonly calls: readonly HoldCall[];
  readonly waits: "delay" | "interval" | "none";
};

export const notHeld = { held: false, count: 0 } as const;

export function holdAfter(hold: Hold, signal: HoldSignal): HoldStep {
  switch (signal.kind) {
    case "start":
      return { hold: { held: true, count: 0 }, calls: ["onStart", "onTrigger"], waits: "none" };
    case "due":
      return { hold, calls: ["onTrigger"], waits: "none" };
    case "triggered": {
      const wait = hold.count === 0 ? "delay" : "interval";
      return {
        hold: { held: true, count: hold.count + 1 },
        calls: [],
        waits: signal.repeats ? wait : "none",
      };
    }
    case "stop":
      return { hold: notHeld, calls: hold.held ? ["onStop"] : [], waits: "none" };
  }
}
