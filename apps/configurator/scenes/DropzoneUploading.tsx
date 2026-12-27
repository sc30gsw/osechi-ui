import { Dropzone, type DropzoneStatusProps } from "@osechi/dropzone";

export function Demo(props: DropzoneStatusProps) {
  return (
    <Dropzone progress={40} onDrop={() => undefined}>
      <Dropzone.Idle>Drag an image here</Dropzone.Idle>
      <Dropzone.Uploading {...props}>Uploading the image</Dropzone.Uploading>
    </Dropzone>
  );
}
