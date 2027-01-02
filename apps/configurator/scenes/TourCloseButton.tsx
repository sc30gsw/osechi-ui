import { Button, Tour, type TourCloseButtonProps } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: TourCloseButtonProps) {
  const [active, setActive] = createSignal(false);
  return (
    <>
      <Button onClick={() => setActive(true)}>Start the tour</Button>
      <Tour.Root active={active()} onClose={() => setActive(false)} stepsCount={3}>
        <Tour.Overlay />
        <Tour.Tooltip mounted>
          <Tour.CloseButton {...props} />
          <Tour.Title>Welcome</Tour.Title>
          <Tour.Body>This is your page.</Tour.Body>
          <Tour.Navigation />
        </Tour.Tooltip>
      </Tour.Root>
    </>
  );
}
