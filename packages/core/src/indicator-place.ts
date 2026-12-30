type Block = "top" | "middle" | "bottom";
type Inline = "start" | "center" | "end";

/** @public */
export type IndicatorPosition = `${Block}-${Inline}`;

/** @public */
export type IndicatorOffset = number | { readonly x: number; readonly y: number };

type Length = number | "50%" | undefined;

type Place = {
  readonly top: Length;
  readonly bottom: Length;
  readonly left: Length;
  readonly right: Length;
  readonly translateX: "-50%" | "50%";
  readonly translateY: "-50%" | "50%";
};

export function placeOf(position: IndicatorPosition, offset: IndicatorOffset): Place {
  const { x, y } = typeof offset === "number" ? { x: offset, y: offset } : offset;
  const atTheBottom = position.startsWith("bottom");
  const atTheEnd = position.endsWith("end");
  return {
    top: atTheBottom ? undefined : position.startsWith("middle") ? "50%" : y,
    bottom: atTheBottom ? y : undefined,
    left: atTheEnd ? undefined : position.endsWith("center") ? "50%" : x,
    right: atTheEnd ? x : undefined,
    translateX: atTheEnd ? "50%" : "-50%",
    translateY: atTheBottom ? "50%" : "-50%",
  };
}
