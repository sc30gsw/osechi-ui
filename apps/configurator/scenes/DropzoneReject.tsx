import { Dropzone, type DropzoneStatusProps } from "@osechi/dropzone";

export function Demo(props: DropzoneStatusProps) {
  return (
    <Dropzone accept={["image/*"]} onDrop={() => undefined}>
      <Dropzone.Accept>Drop to add the image</Dropzone.Accept>
      <Dropzone.Reject {...props}>Only images can be added</Dropzone.Reject>
      <Dropzone.Idle>Drag an image here</Dropzone.Idle>
    </Dropzone>
  );
}
