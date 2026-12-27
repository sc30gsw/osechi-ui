import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import type { HighlightPiece, HighlightTerm } from "#/src/highlight-pieces.ts";
import { Mark } from "#/src/Mark.tsx";
import type { StyleValue } from "#/src/styles-api.ts";

type HighlightMarksProps = {
  readonly pieces: readonly HighlightPiece[];
  readonly color: OsechiColor | undefined;
  readonly styles: StyleValue;
  readonly unstyled: boolean | undefined;
};

const readableOnGradientText = { "-webkit-text-fill-color": "currentcolor" } as const;

export function HighlightMarks(props: HighlightMarksProps): JSX.Element {
  const colorOf = (term: HighlightTerm): OsechiColor | undefined => {
    if (term.color) return term.color;
    return props.color;
  };
  return (
    <For each={props.pieces} keyed={false}>
      {(piece) => (
        <Show when={piece().term} fallback={<span>{piece().text}</span>}>
          {(term) => (
            <Mark
              color={colorOf(term())}
              data-highlight={piece().text}
              style={[readableOnGradientText, props.styles]}
              unstyled={props.unstyled}
            >
              {piece().text}
            </Mark>
          )}
        </Show>
      )}
    </For>
  );
}
