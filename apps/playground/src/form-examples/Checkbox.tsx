import type { InputProps } from "@osechi/form";

export function Checkbox(props: { label: string; input: InputProps<boolean> }) {
  return (
    <label>
      <input
        type="checkbox"
        ref={props.input.ref}
        checked={props.input.checked}
        onChange={(event) => props.input.onChange(event)}
        onFocus={() => props.input.onFocus?.()}
        onBlur={() => props.input.onBlur?.()}
      />
      {props.label}
    </label>
  );
}
