import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import type { GivenToPart } from "#/src/parts.ts";
import { filledShareOf } from "#/src/rating-scale.ts";
import { rendersSomething } from "#/src/renders-something.ts";

export type RatingSymbolGiven = string | number | boolean | null | ((value: number) => JSX.Element);

type RatingSymbolProps = {
  readonly rating: number;
  readonly filled: boolean;
  readonly full: RatingSymbolGiven | undefined;
  readonly empty: RatingSymbolGiven | undefined;
  readonly readOnly: boolean | undefined;
  readonly part: (name: "label" | "symbolBody" | "starSymbol", given?: GivenToPart) => object;
};

export function RatingSymbol(props: RatingSymbolProps): JSX.Element {
  const own = children(() => {
    const given = props.filled ? props.full : props.empty;
    return typeof given === "function" ? given(props.rating) : given;
  });
  const body = props.part("symbolBody", () => {
    const share = filledShareOf(props.rating);
    return share === 1
      ? undefined
      : { style: { "--rating-hidden": `${Number(((1 - share) * 100).toFixed(4))}%` } };
  });
  const star = props.part("starSymbol");
  return (
    <div
      {...props.part("label")}
      data-read-only={props.readOnly ? "" : undefined}
      aria-hidden="true"
    >
      <div {...body}>
        <Show
          when={rendersSomething(own())}
          fallback={
            <svg
              {...star}
              data-filled={props.filled ? "" : undefined}
              viewBox="0 0 24 24"
              stroke-width="2"
              stroke-linejoin="round"
            >
              <path d="M12 2.6 14.7 8.88 21.51 9.51 16.37 14.02 17.88 20.69 12 17.2 6.12 20.69 7.63 14.02 2.49 9.51 9.3 8.88Z" />
            </svg>
          }
        >
          {own()}
        </Show>
      </div>
    </div>
  );
}
