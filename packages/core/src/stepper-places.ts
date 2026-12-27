import { isServer, type JSX, ssr } from "@solidjs/web";
import {
  type Accessor,
  createContext,
  createRoot,
  createUniqueId,
  DEV,
  getOwner,
  onCleanup,
  onSettled,
  runWithOwner,
  useContext,
} from "solid-js";
import { warnDuringDevelopment } from "#/src/development-warning.ts";

export type PlaceOfAStep = {
  readonly index: Accessor<number>;
  readonly isLast: Accessor<boolean>;
};

type Place = {
  readonly draw?: (at: PlaceOfAStep) => JSX.Element;
  readonly drawContent: (within: (content: () => JSX.Element) => JSX.Element) => JSX.Element;
};

type Placed = { readonly [placeKey]: Place };

type StepBeingDrawn = { readonly props: object; readonly at: PlaceOfAStep };

export const StepBeingDrawnContext = createContext<StepBeingDrawn | null>(null);

export function usePlaceOf(props: object): PlaceOfAStep | undefined {
  const step = useContext(StepBeingDrawnContext);
  return step?.props === props ? step.at : undefined;
}

const placeKey: unique symbol = Symbol("stepper place");

const isPlaced = (child: unknown): child is Placed =>
  typeof child === "object" && child !== null && placeKey in child;

export function placeOf(child: unknown): Place | undefined {
  return isPlaced(child) ? child[placeKey] : undefined;
}

export function isCompleted(child: unknown): boolean {
  const place = placeOf(child);
  return place !== undefined && place.draw === undefined;
}

function standingFor(place: Place, part: string): Placed {
  let reported = false;
  const reportMisplaced = () => {
    if (reported) return;
    reported = true;
    warnDuringDevelopment(
      () =>
        `${part} is inside an element, where its Stepper does not draw it, or inside a Loading that waits on the server, which leaves it out of the server's HTML. Take it out of the element, and put the Loading around the Stepper or inside the content of a step.`,
    );
  };
  if (isServer) {
    const node = DEV
      ? Object.defineProperty(ssr(""), "t", {
          get: () => {
            reportMisplaced();
            return "";
          },
        })
      : ssr("");
    return Object.assign(node, { [placeKey]: place });
  }
  const mark = document.createComment(part);
  if (DEV) {
    onSettled(() => {
      if (mark.parentNode !== null) reportMisplaced();
    });
  }
  return Object.assign(mark, { [placeKey]: place });
}

export function placed(
  part: string,
  given: {
    readonly draw?: (at: PlaceOfAStep) => JSX.Element;
    readonly content: () => JSX.Element;
  },
): JSX.Element {
  const writtenIn = getOwner();
  const inside = (draw: () => JSX.Element): JSX.Element => {
    const id = createUniqueId();
    const { owner, dispose } = runWithOwner(writtenIn, () =>
      createRoot((dispose) => ({ owner: getOwner(), dispose }), { id }),
    );
    onCleanup(dispose);
    return runWithOwner(owner, draw);
  };
  const { draw, content } = given;
  return standingFor(
    {
      draw: draw && ((at) => inside(() => draw(at))),
      drawContent: (within) => inside(() => within(content)),
    },
    part,
  ) as unknown as JSX.Element;
}
