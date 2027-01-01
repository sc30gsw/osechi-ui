import { Center } from "@osechi/core";
import { DeviceFrame, type DeviceFrameProps } from "@osechi/animated";

export function Demo(props: DeviceFrameProps) {
  return (
    <DeviceFrame {...props}>
      <Center h="100%">Your app</Center>
    </DeviceFrame>
  );
}
