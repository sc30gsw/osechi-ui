import type { JSX } from "@solidjs/web";
import { createMemo, omit, Show } from "solid-js";
import { Box } from "#/src/Box.tsx";
import { callHandler } from "#/src/call-handler.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { SplitterGrip } from "#/src/splitter-grip.tsx";
import type { SplitterHandleIcon, SplitterHandleProps } from "#/src/splitter-types.ts";

const keptHere = [
  "disabled",
  "onDblClick",
  "onKeyDown",
  "onPointerDown",
  "tabindex",
  "withHandle",
] as const;

type Handling = {
  readonly "data-active": "" | undefined;
  readonly onPointerDown: (event: PointerEvent) => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onDblClick: () => void;
};

type HandleProps = {
  readonly part: (name: "handle" | "thumb", given?: GivenToPart) => object;
  readonly given: SplitterHandleProps;
  readonly handling: Handling;
  readonly paneId: string | undefined;
  readonly paneLabel: string | undefined;
  readonly orientation: "horizontal" | "vertical";
  readonly icon: SplitterHandleIcon | undefined;
  readonly withHandle: boolean;
  readonly unstyled: boolean | undefined;
};

export function SplitterHandle(props: HandleProps): JSX.Element {
  const thumb = createMemo(
    () => (
      <Show when={props.given.withHandle ?? props.withHandle}>
        <div
          {...props.part("thumb")}
          data-orientation={props.orientation}
          data-disabled={props.given.disabled ? "" : undefined}
          data-active={props.handling["data-active"]}
        >
          <Show
            when={props.icon !== undefined}
            fallback={<SplitterGrip orientation={props.orientation} />}
          >
            {typeof props.icon === "function" ? props.icon() : props.icon}
          </Show>
        </div>
      </Show>
    ),
    { lazy: true },
  );
  return (
    <Box
      aria-controls={props.paneId}
      aria-label={props.paneLabel}
      unstyled={props.unstyled}
      {...props.part("handle", () => omit(props.given, ...keptHere))}
      {...props.handling}
      tabindex={props.given.disabled ? -1 : (props.given.tabindex ?? 0)}
      onPointerDown={(event) => {
        callHandler(props.given.onPointerDown, event);
        props.handling.onPointerDown(event);
      }}
      onKeyDown={(event) => {
        callHandler(props.given.onKeyDown, event);
        props.handling.onKeyDown(event);
      }}
      onDblClick={(event) => {
        callHandler(props.given.onDblClick, event);
        props.handling.onDblClick();
      }}
    >
      {thumb()}
    </Box>
  );
}
