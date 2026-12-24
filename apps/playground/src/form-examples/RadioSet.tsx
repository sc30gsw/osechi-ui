import type { InputProps } from "@osechi/form";
import { For } from "solid-js";

export function RadioSet<Option extends string>(props: {
  legend: string;
  name: string;
  options: readonly Option[];
  input: (option: Option) => InputProps<string>;
}) {
  return (
    <fieldset>
      <legend>{props.legend}</legend>
      <For each={props.options}>
        {(option) => (
          <label>
            <input name={props.name} {...props.input(option)} type="radio" />
            {option}
          </label>
        )}
      </For>
    </fieldset>
  );
}
