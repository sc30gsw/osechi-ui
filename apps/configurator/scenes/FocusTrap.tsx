import { Button, FocusTrap, type FocusTrapProps } from "@osechi/core";

export function Demo(props: FocusTrapProps) {
  return (
    <FocusTrap {...props}>
      <div>
        <Button>First</Button>
        <Button>Second</Button>
      </div>
    </FocusTrap>
  );
}
