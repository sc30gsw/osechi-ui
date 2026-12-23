import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { useShownDrag } from "#/src/internal-dropzone-context.ts";
import type { DragShown } from "#/src/internal-dropzone-states.ts";

export type DropzoneStatusProps = {
  /** Text, or a list, is wrapped in a `span`. */
  children?: JSX.Element;
};

function InSpanUnlessAnElement(props: DropzoneStatusProps): JSX.Element {
  const resolved = children(() => props.children);
  const isElement = () => typeof resolved() === "object" && !Array.isArray(resolved());
  return (
    <Show when={isElement()} fallback={<span>{resolved()}</span>}>
      {resolved()}
    </Show>
  );
}

function statusComponent(part: string, status: DragShown) {
  return (props: DropzoneStatusProps): JSX.Element => {
    const shown = useShownDrag(part);
    return (
      <Show when={shown() === status}>
        <InSpanUnlessAnElement>{props.children}</InSpanUnlessAnElement>
      </Show>
    );
  };
}

/** Shows its children while files that can be dropped are over the `Dropzone`. */
export const DropzoneAccept = statusComponent("Dropzone.Accept", "accept");

/** Shows its children while files that cannot be dropped are over the `Dropzone`. */
export const DropzoneReject = statusComponent("Dropzone.Reject", "reject");

/** Shows its children while neither `Dropzone.Accept` nor `Dropzone.Reject` shows. */
export const DropzoneIdle = statusComponent("Dropzone.Idle", "idle");
