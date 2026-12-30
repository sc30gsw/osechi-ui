import { Button, FocusTrap, type FocusTrapInitialFocusProps } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: FocusTrapInitialFocusProps) {
  const [active, setActive] = createSignal(false);
  return (
    <>
      <Button onClick={() => setActive((holding) => !holding)}>Hold focus</Button>
      <FocusTrap active={active()}>
        <div>
          <FocusTrap.InitialFocus {...props}>Two buttons</FocusTrap.InitialFocus>
          <Button>First</Button>
          <Button>Second</Button>
        </div>
      </FocusTrap>
    </>
  );
}
