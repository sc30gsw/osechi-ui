import type { JSX } from "@solidjs/web";
import { dynamicComponent, omit, Show } from "solid-js";
import {
  builtInLoaders,
  defaultLoaders,
  type LoaderDrawing,
  LoaderDrawingContext,
  LoaderShape,
} from "#/src/loader-shapes.tsx";
import type { LoaderComponent, LoaderRootProps } from "#/src/loader-types.ts";

type LoaderRootGiven = LoaderRootProps & {
  readonly loader: LoaderComponent;
  readonly content: JSX.Element;
  readonly drawing: LoaderDrawing;
};

export function LoaderRoot(props: LoaderRootGiven) {
  const root = omit(props, "loader", "content", "drawing");
  const builtIn = () => builtInLoaders.find((shape) => defaultLoaders[shape] === props.loader);
  const Custom = dynamicComponent(() => props.loader);
  return (
    <LoaderDrawingContext value={() => props.drawing}>
      <Show when={props.content === undefined} fallback={<div {...root}>{props.content}</div>}>
        <Show when={builtIn()} fallback={<Custom {...root} />}>
          {(shape) => <LoaderShape {...root} shape={shape()} onRoot />}
        </Show>
      </Show>
    </LoaderDrawingContext>
  );
}
