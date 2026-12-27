import type { JSX } from "@solidjs/web";
import { type Accessor, createRoot, getOwner, runWithOwner } from "solid-js";
import { rendersSomething } from "#/src/renders-something.ts";

export type PlaceOfAStep = {
  readonly index: Accessor<number>;
  readonly isLast: Accessor<boolean>;
};

type StepPlace = {
  readonly kind: "step";
  readonly draw: (at: PlaceOfAStep) => JSX.Element;
  readonly drawContent: (within: ContentOf) => JSX.Element;
};

type CompletedPlace = {
  readonly kind: "completed";
  readonly drawContent: (within: ContentOf) => JSX.Element;
};

type ContentOf = (content: () => JSX.Element) => JSX.Element;

type Place = StepPlace | CompletedPlace;

type PlacesOfAStepper = {
  readonly steps: readonly StepPlace[];
  readonly completed: CompletedPlace | undefined;
};

const placeKey: unique symbol = Symbol("stepper place");

type Placed = { readonly [placeKey]: Place };

const isPlaced = (child: unknown): child is Placed =>
  typeof child === "object" && child !== null && placeKey in child;

function placed(place: Place): JSX.Element {
  const child: Placed = { [placeKey]: place };
  return child as unknown as JSX.Element;
}

function drawnWhereItWasWritten(): <T>(draw: () => T) => T {
  const owner = createRoot(() => getOwner());
  return (draw) => runWithOwner(owner, draw);
}

type StepToPlace = {
  readonly draw: () => JSX.Element;
  readonly content: () => JSX.Element;
};

export function createPlaceOfAStep(): PlaceOfAStep & {
  readonly take: (step: StepToPlace) => JSX.Element;
} {
  const inside = drawnWhereItWasWritten();
  let given: PlaceOfAStep | undefined;
  const at = () => {
    if (given === undefined) throw new Error("A Stepper.Step has no place until it is drawn.");
    return given;
  };
  return {
    index: () => at().index(),
    isLast: () => at().isLast(),
    take: (step) =>
      placed({
        kind: "step",
        draw: (place) => {
          given = place;
          return inside(step.draw);
        },
        drawContent: (within) => inside(() => within(step.content)),
      }),
  };
}

export function placeCompleted(content: () => JSX.Element): JSX.Element {
  const inside = drawnWhereItWasWritten();
  return placed({
    kind: "completed",
    drawContent: (within) => inside(() => within(content)),
  });
}

export function createPlaces(children: Accessor<readonly unknown[]>): Accessor<PlacesOfAStepper> {
  const others = new WeakMap<object, StepPlace>();
  const otherChild = (child: unknown): StepPlace => {
    const known = typeof child === "object" && child !== null ? others.get(child) : undefined;
    if (known !== undefined) return known;
    const place: StepPlace = {
      kind: "step",
      draw: () => child as JSX.Element,
      drawContent: () => undefined,
    };
    if (typeof child === "object" && child !== null) others.set(child, place);
    return place;
  };
  return () => {
    const places = children()
      .filter(rendersSomething)
      .map((child) => (isPlaced(child) ? child[placeKey] : otherChild(child)));
    return {
      steps: places.filter((place) => place.kind === "step"),
      completed: places.find((place) => place.kind === "completed"),
    };
  };
}
