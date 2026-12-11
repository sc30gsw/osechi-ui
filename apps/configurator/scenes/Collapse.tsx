import { Collapse, type CollapseProps } from "@osechi/core";

export function Demo(props: CollapseProps) {
  return (
    <Collapse {...props}>
      <p>Shown while expanded</p>
    </Collapse>
  );
}
