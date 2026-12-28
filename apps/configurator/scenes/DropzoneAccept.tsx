import { Dropzone, type DropzoneStatusProps } from "@osechi/dropzone";

export function Demo(props: DropzoneStatusProps) {
  return (
    <Dropzone accept={["image/*"]} onDrop={() => undefined}>
      <Dropzone.Accept {...props}>Drop to add the image</Dropzone.Accept>
      <Dropzone.Reject>Only images can be added</Dropzone.Reject>
      <Dropzone.Idle>Drag an image here</Dropzone.Idle>
    </Dropzone>
  );
}
