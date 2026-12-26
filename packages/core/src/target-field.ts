import { createContext, omit, useContext } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";

type Given = Readonly<Record<string, unknown>>;

export type TargetOffer = { readonly take: () => Given | undefined };

export const TargetOfferContext = createContext<TargetOffer | null>(null);

export function createTargetOffer(given: Given) {
  let state: "closed" | "open" | "taken" = "closed";
  return {
    take: () => {
      if (state !== "open") return undefined;
      state = "taken";
      return given;
    },
    during: <Made>(make: () => Made): Made => {
      state = "open";
      const made = make();
      if (state === "open") state = "closed";
      return made;
    },
    isTaken: () => state === "taken",
  };
}

const apart = ["class", "ref", "onKeyDown", "onClick"] as const;

export function takeOfferedProps(own: () => Given) {
  const given = useContext(TargetOfferContext)?.take();
  const attributes = given === undefined ? undefined : omit(given, ...apart);
  return {
    clicked: (event: MouseEvent) => callHandler(given?.onClick, event),
    onTheField: (): Given =>
      given === undefined
        ? {}
        : {
            ...Object.fromEntries(
              Object.entries(attributes ?? {}).filter(([, value]) => value !== undefined),
            ),
            ref: [own().ref, given.ref],
            onKeyDown: (event: KeyboardEvent) => {
              callHandler(own().onKeyDown, event);
              callHandler(given.onKeyDown, event);
            },
          },
  };
}
