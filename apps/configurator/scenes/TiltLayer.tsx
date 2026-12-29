import { Card, Text, Tilt, type TiltLayerProps } from "@osechi/core";

export function Demo(props: TiltLayerProps) {
  return (
    <Tilt>
      <Card w={240}>
        <Tilt.Layer {...props}>
          <Text>Sencha</Text>
        </Tilt.Layer>
        <Text>Picked in May</Text>
      </Card>
    </Tilt>
  );
}
