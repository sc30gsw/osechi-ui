import { Button, Group, Tour, type TourProps } from "@osechi/core";

export function Demo(props: TourProps) {
  return (
    <Group>
      <Button id="tour-save">Save</Button>
      <Button id="tour-share">Share</Button>
      <Tour {...props}>
        <Tour.Step target="#tour-save" title="Save">
          Keep your page here.
        </Tour.Step>
        <Tour.Step target="#tour-share" title="Share">
          Send it to a friend.
        </Tour.Step>
      </Tour>
    </Group>
  );
}
