import { Dropzone, type DropzoneFullScreenProps } from "@osechi/dropzone";
import { createSignal } from "solid-js";

export function Demo(props: DropzoneFullScreenProps) {
  const [names, setNames] = createSignal<string[]>([]);
  return (
    <>
      <p>Drag files over this page. Added: {names().join(", ") || "nothing yet"}</p>
      <Dropzone.FullScreen {...props} onDrop={(files) => setNames(files.map(({ name }) => name))}>
        Drop the files anywhere
      </Dropzone.FullScreen>
    </>
  );
}
