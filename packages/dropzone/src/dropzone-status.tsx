import type { JSX } from "@solidjs/web";
import { children, Show, untrack } from "solid-js";
import { type DropzoneShown, useShown } from "#/src/internal-dropzone-context.ts";

export type DropzoneStatusProps = {
  /** Text, or a list, is wrapped in a `span`. */
  children?: JSX.Element;
};

type ShownInProps = DropzoneStatusProps & { part: string; status: DropzoneShown };

function ShownIn(props: ShownInProps): JSX.Element {
  const shown = useShown(untrack(() => props.part));
  return (
    <Show when={shown() === props.status}>
      <InSpanUnlessAnElement>{props.children}</InSpanUnlessAnElement>
    </Show>
  );
}

function InSpanUnlessAnElement(props: DropzoneStatusProps): JSX.Element {
  const resolved = children(() => props.children);
  const isElement = () => typeof resolved() === "object" && !Array.isArray(resolved());
  return (
    <Show when={isElement()} fallback={<span>{resolved()}</span>}>
      {resolved()}
    </Show>
  );
}

/** Shows its children while files that can be dropped are over the `Dropzone`. */
export function DropzoneAccept(props: DropzoneStatusProps): JSX.Element {
  return (
    <ShownIn part="Dropzone.Accept" status="accept">
      {props.children}
    </ShownIn>
  );
}

/** Shows its children while files that cannot be dropped are over the `Dropzone`. */
export function DropzoneReject(props: DropzoneStatusProps): JSX.Element {
  return (
    <ShownIn part="Dropzone.Reject" status="reject">
      {props.children}
    </ShownIn>
  );
}

/** Shows its children while none of `Dropzone.Accept`, `Dropzone.Reject` and `Dropzone.Uploading` shows. */
export function DropzoneIdle(props: DropzoneStatusProps): JSX.Element {
  return (
    <ShownIn part="Dropzone.Idle" status="idle">
      {props.children}
    </ShownIn>
  );
}

/** Shows its children while the `Dropzone` has a `progress`. */
export function DropzoneUploading(props: DropzoneStatusProps): JSX.Element {
  return (
    <ShownIn part="Dropzone.Uploading" status="uploading">
      {props.children}
    </ShownIn>
  );
}
