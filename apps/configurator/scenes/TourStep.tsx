import { Button, Group, Tour, type TourStepProps } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: TourStepProps) {
  const [active, setActive] = createSignal(false);
  return (
    <Group>
      <Button onClick={() => setActive(true)}>Start the tour</Button>
      <Button id="tour-step-save">Save</Button>
      <Tour active={active()} onClose={() => setActive(false)}>
        <Tour.Step {...props}>Keep your page here.</Tour.Step>
      </Tour>
    </Group>
  );
}
