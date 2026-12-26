import { Button, CopyButton, type CopyButtonProps } from "@osechi/core";

export function Demo(props: CopyButtonProps) {
  return (
    <CopyButton {...props}>
      {({ copied, copy }) => <Button onClick={copy}>{copied() ? "Copied" : "Copy link"}</Button>}
    </CopyButton>
  );
}
