import type { JSX } from "@solidjs/web";
import { dynamicComponent, Show } from "solid-js";
import { type LoaderDrawing, LoaderDrawingContext, LoaderShape } from "#/src/loader-shapes.tsx";
import type { BuiltInLoader, LoaderComponent, LoaderRootProps } from "#/src/loader-types.ts";

type LoaderRootGiven = {
  readonly root: LoaderRootProps;
  readonly loader: BuiltInLoader | LoaderComponent;
  readonly content: JSX.Element;
  readonly drawing: LoaderDrawing;
};

export function LoaderRoot(props: LoaderRootGiven) {
  const shape = () => (typeof props.loader === "string" ? props.loader : undefined);
  const Custom = dynamicComponent(() =>
    typeof props.loader === "string" ? undefined : props.loader,
  );
  return (
    <LoaderDrawingContext value={() => props.drawing}>
      <Show
        when={props.content === undefined}
        fallback={<div {...props.root}>{props.content}</div>}
      >
        <Show when={shape()} fallback={<Custom {...props.root} />}>
          {(drawn) => <LoaderShape shape={drawn()} root={props.root} />}
        </Show>
      </Show>
    </LoaderDrawingContext>
  );
}
