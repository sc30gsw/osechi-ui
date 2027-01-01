import { Card, Text, Tilt, type TiltProps, Title } from "@osechi/core";

export function Demo(props: TiltProps) {
  return (
    <Tilt {...props}>
      <Card w={240}>
        <Tilt.Layer depth={0.8}>
          <Title order={3}>Sencha</Title>
        </Tilt.Layer>
        <Tilt.Layer depth={0.3}>
          <Text>Picked in May</Text>
        </Tilt.Layer>
      </Card>
    </Tilt>
  );
}
