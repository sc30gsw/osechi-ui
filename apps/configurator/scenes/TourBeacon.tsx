import { Button, Tour, type TourBeaconProps } from "@osechi/core";

export function Demo(props: TourBeaconProps) {
  return (
    <>
      <Button id="tour-beacon-save">Save</Button>
      <Tour.Root active stepsCount={1}>
        <Tour.Beacon {...props} />
      </Tour.Root>
    </>
  );
}
