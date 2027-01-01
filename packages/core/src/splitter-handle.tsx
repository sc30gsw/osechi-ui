import type { JSX } from "@solidjs/web";
import { createMemo, omit, Show } from "solid-js";
import { Box } from "#/src/Box.tsx";
import { callHandler } from "#/src/call-handler.ts";
import { givenUnder } from "#/src/part-attributes.ts";
import type { GivenToPart } from "#/src/parts.ts";
import type { PlacedPane } from "#/src/splitter-context.ts";
import { SplitterGrip } from "#/src/splitter-grip.tsx";
import { textId } from "#/src/text-id.ts";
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
  readonly "data-disabled": "" | undefined;
  readonly "data-orientation": "horizontal" | "vertical";
  readonly onPointerDown: (event: PointerEvent) => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onDblClick: () => void;
};

type HandleProps = {
  readonly part: (name: "handle" | "thumb", given?: GivenToPart) => object;
  readonly given: SplitterHandleProps;
  readonly handling: Handling;
  readonly pane: PlacedPane | undefined;
  readonly icon: SplitterHandleIcon | undefined;
  readonly variant: "bar" | "dots";
  readonly withHandle: boolean;
  readonly unstyled: boolean | undefined;
};

function runsUnlessPrevented<Given extends Event>(
  given: unknown,
  event: Given,
  own: (event: Given) => void,
): void {
  callHandler(given, event);
  if (!event.defaultPrevented) own(event);
}

export function SplitterHandle(props: HandleProps): JSX.Element {
  const isBar = () => props.icon === undefined && props.variant === "bar";
  const thumb = createMemo(
    () => (
      <Show when={props.given.withHandle ?? props.withHandle}>
        <div
          {...props.part("thumb")}
          data-orientation={props.handling["data-orientation"]}
          data-disabled={props.handling["data-disabled"]}
          data-active={props.handling["data-active"]}
          data-bar={isBar() ? "" : undefined}
        >
          <Show
            when={props.icon !== undefined}
            fallback={
              <SplitterGrip
                orientation={props.handling["data-orientation"]}
                variant={props.variant}
              />
            }
          >
            {typeof props.icon === "function" ? props.icon() : props.icon}
          </Show>
        </div>
      </Show>
    ),
    { lazy: true },
  );
  const handle = props.part("handle", () => omit(props.given, ...keptHere));
  const given = (name: string) => textId(givenUnder(handle, name));
  return (
    <Box
      unstyled={props.unstyled}
      {...handle}
      aria-controls={given("aria-controls") ?? props.pane?.id()}
      aria-label={given("aria-label") ?? props.pane?.label()}
      {...props.handling}
      tabindex={props.given.disabled ? -1 : (props.given.tabindex ?? 0)}
      onPointerDown={(event) =>
        runsUnlessPrevented(props.given.onPointerDown, event, props.handling.onPointerDown)
      }
      onKeyDown={(event) =>
        runsUnlessPrevented(props.given.onKeyDown, event, props.handling.onKeyDown)
      }
      onDblClick={(event) =>
        runsUnlessPrevented(props.given.onDblClick, event, props.handling.onDblClick)
      }
    >
      {thumb()}
    </Box>
  );
}
