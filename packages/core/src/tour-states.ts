/** @public */
export type TourMode = "guided" | "beacon";

type Shown = {
  readonly active: boolean;
  readonly mode: TourMode;
  readonly step: number;
  readonly beacon: number | undefined;
  readonly count: number;
};

type Report = { readonly closed?: number; readonly opened?: number };

export function openStepOf({ active, mode, step, beacon, count }: Shown): number | undefined {
  const index = mode === "beacon" ? beacon : step;
  return active && index !== undefined && index >= 0 && index < count ? index : undefined;
}

export function stepAfter(step: number, count: number): number | "close" {
  return step < count - 1 ? step + 1 : "close";
}

export function stepBefore(step: number): number {
  return step > 0 ? step - 1 : step;
}

export function reportOf(reported: number | undefined, open: number | undefined): Report {
  return reported === open ? {} : { closed: reported, opened: open };
}

type BeaconWanted = {
  readonly active: boolean;
  readonly mode: TourMode;
  readonly beacon: number | undefined;
};

export function showsBeacons({ active, mode, beacon }: BeaconWanted): boolean {
  return active && mode === "beacon" && beacon === undefined;
}
