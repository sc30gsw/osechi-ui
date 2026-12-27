import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { VisuallyHidden } from "#/src/VisuallyHidden.tsx";

export function TreeMoveTexts(props: {
  readonly shown: boolean;
  readonly instructionsId: string;
  readonly instructions: string;
  readonly announcement: string;
  readonly children: JSX.Element;
}): JSX.Element {
  return (
    <>
      {props.children}
      <Show when={props.shown}>
        <div id={props.instructionsId} hidden>
          {props.instructions}
        </div>
        <VisuallyHidden aria-live="assertive" aria-atomic="true">
          {props.announcement}
        </VisuallyHidden>
      </Show>
    </>
  );
}
