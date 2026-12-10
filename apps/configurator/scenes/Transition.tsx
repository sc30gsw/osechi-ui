import { Transition, type TransitionProps } from "@osechi/core";

export function Demo(props: TransitionProps) {
  return (
    <Transition {...props}>{(style) => <p style={style()}>Shown while mounted</p>}</Transition>
  );
}
