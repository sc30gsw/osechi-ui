export type DragTargets<Target> = readonly Target[];

export type DragSignal<Target> =
  | { readonly type: "entered"; readonly target: Target }
  | {
      readonly type: "left";
      readonly target: Target;
      readonly isInside: (target: Target) => boolean;
    }
  | { readonly type: "ended" };

export function targetsAfter<Target>(
  targets: DragTargets<Target>,
  signal: DragSignal<Target>,
): DragTargets<Target> {
  switch (signal.type) {
    case "entered":
      return targets.concat(signal.target);
    case "left": {
      const left = targets.indexOf(signal.target);
      return targets.filter((target, index) => index !== left && signal.isInside(target));
    }
    case "ended":
      return [];
  }
}
