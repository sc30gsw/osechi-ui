import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { untrack } from "solid-js";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import type { AnyProps } from "#/src/headless.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import { textId } from "#/src/text-id.ts";

type FileInputControlProps = {
  readonly component: ValidComponent;
  readonly control: AnyProps;
  readonly ref: (element: HTMLElement) => void;
  readonly valueId: string;
  readonly withAria: boolean;
};

export function FileInputControl(props: FileInputControlProps) {
  const wrapper = useInputWrapper();
  const labelledBy = () => {
    const given = textId(props.control["aria-labelledby"]);
    const id = textId(props.control.id);
    const label = id && wrapper?.labelIdOf(id);
    if (!props.withAria || (given && given !== label)) return given;
    const name = props.control["aria-label"] ? id : label;
    return name && `${name} ${props.valueId}`;
  };
  const Control = dynamic(() => props.component);
  return (
    <Control
      {...props.control}
      {...buttonAttributes({}, "button")}
      ref={untrack(() => [props.control.ref as JSX.Ref<HTMLElement>, props.ref])}
      aria-labelledby={labelledBy()}
      aria-required={undefined}
    />
  );
}
