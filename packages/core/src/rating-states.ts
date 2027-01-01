export type RatingLook = { readonly pointed?: number; readonly previewed?: number };

export type RatingSignal =
  | { readonly name: "point"; readonly to: number }
  | { readonly name: "leave" }
  | { readonly name: "arrow"; readonly to: number }
  | { readonly name: "blur" }
  | { readonly name: "ask"; readonly to: number; readonly from: number; readonly clears: boolean };

export type RatingStep = {
  readonly look: RatingLook;
  readonly hover?: number;
  readonly change?: number;
};

const nothingPointed = -1;

export function afterRatingSignal(look: RatingLook, signal: RatingSignal): RatingStep {
  const { pointed, previewed } = look;
  switch (signal.name) {
    case "point": {
      const { to } = signal;
      return { look: { pointed: to, previewed: to }, hover: to === pointed ? undefined : to };
    }
    case "leave":
      return { look: {}, hover: pointed === undefined ? undefined : nothingPointed };
    case "arrow":
      return { look: { pointed, previewed: signal.to } };
    case "blur":
      return { look: previewed === pointed ? look : { pointed } };
    case "ask": {
      const { to, from, clears } = signal;
      return { look: { pointed }, change: clears && to === from ? 0 : to };
    }
  }
}
