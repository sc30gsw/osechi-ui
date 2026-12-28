import { Dropzone, type DropzoneProps } from "@osechi/dropzone";
import { createSignal } from "solid-js";

export function Demo(props: DropzoneProps) {
  const [names, setNames] = createSignal<string[]>([]);
  return (
    <>
      <Dropzone {...props} onDrop={(files) => setNames(files.map(({ name }) => name))}>
        <Dropzone.Accept>Drop to add the files</Dropzone.Accept>
        <Dropzone.Reject>These files cannot be added</Dropzone.Reject>
        <Dropzone.Idle>Drag files here, or press to pick them</Dropzone.Idle>
        <Dropzone.Uploading>Uploading the files</Dropzone.Uploading>
      </Dropzone>
      <p>Added: {names().join(", ") || "nothing yet"}</p>
    </>
  );
}
