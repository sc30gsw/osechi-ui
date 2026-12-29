import type { JSX } from "@solidjs/web";
import { untrack } from "solid-js";
import type { RatingRadioEvents } from "#/src/create-rating.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { placeOf, type RatingScale } from "#/src/rating-scale.ts";

type RatingRadioProps = {
  readonly rating: number;
  readonly scale: RatingScale;
  readonly part: (name: "input", given: GivenToPart) => object;
  readonly name: string;
  readonly label: string;
  readonly checked: boolean;
  readonly disabled: boolean | undefined;
  readonly eventsOf: (rating: () => number) => RatingRadioEvents;
};

const percent = (share: number) => `${share * 100}%`;

export function RatingRadio(props: RatingRadioProps): JSX.Element {
  const place = () => placeOf(props.rating, props.scale);
  const own = props.part("input", () => ({
    style: {
      "--rating-part-start": percent(place().start),
      "--rating-part-width": percent(place().width),
    },
  }));
  const events = untrack(() => props.eventsOf)(() => props.rating);
  return (
    <input
      {...own}
      {...events}
      type="radio"
      aria-label={props.label}
      checked={props.checked}
      disabled={props.disabled}
      name={props.name}
      value={String(props.rating)}
    />
  );
}
