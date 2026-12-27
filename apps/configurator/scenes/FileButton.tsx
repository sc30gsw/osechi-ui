import { Button, FileButton, type FileButtonProps } from "@osechi/core";

export function Demo(props: FileButtonProps) {
  return (
    <FileButton {...props}>
      {({ onClick }) => <Button onClick={onClick}>Upload a photo</Button>}
    </FileButton>
  );
}
